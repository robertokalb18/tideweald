"""Reads the notes of a LilyPond score: the subset of LilyPond used by the Mutopia editions in this soundtrack.

    python3 tools/music/ly2notes.py score.ly            prints a summary
    from ly2notes import read_score; parts, bpm = read_score(path)

Every written note becomes an event (start, duration, MIDI pitch) on a part, one part per staff, as LilyPond's
own MIDI output does. Repeats are unfolded when the score asks for it (\\unfoldRepeats) or when unfold=True.
Grace notes are left out: they take no written time, and LilyPond's MIDI timing for them is not reproduced.
Nothing is added: no harmony, no bass, no ornament. tests: tools/music/verify.py compares this reader with the
publisher MIDI files kept beside the Renaissance editions.
"""
import re
import sys
from fractions import Fraction as F
from pathlib import Path

STEPS = {'c': 0, 'd': 1, 'e': 2, 'f': 3, 'g': 4, 'a': 5, 'b': 6}
SEMIS = [0, 2, 4, 5, 7, 9, 11]
NOTE_RE = re.compile(r"([a-g])((?:isis|eses|is|es|s)*)(?![A-Za-z])")
ITALIANO_RE = re.compile(r"(do|re|mi|fa|sol|la|si)(dd|bb|d|b)?(?![A-Za-z])")
SOLFEGE = {'do': 0, 're': 1, 'mi': 2, 'fa': 3, 'sol': 4, 'la': 5, 'si': 6}
DEUTSCH_RE = re.compile(r"([a-h])((?:isis|eses|is|es|s)*)(?![A-Za-z])")
ENGLISH_RE = re.compile(r"([a-g])((?:ss|ff|s|f|x|-sharp|-flat|sharp|flat)*)(?![A-Za-z])")
DUR_RE = re.compile(r"(\\breve|\\longa|\\maxima|128|64|32|16|8|4|2|1)?(\.*)((?:\*\d+(?:/\d+)?)*)")
NO_ARG = None  # commands we skip without arguments: anything unknown that is not in ARGS below

# Commands that take arguments we must skip (the value says how many 'things').
CONTAINERS = {'PianoStaff', 'GrandStaff', 'ChoirStaff', 'StaffGroup', 'InnerStaffGroup', 'InnerChoirStaff', 'Score'}
STAVES = {'Staff', 'RhythmicStaff', 'DrumStaff', 'VaticanaStaff', 'MensuralStaff', 'PetrucciStaff', 'KievanStaff', 'GregorianTranscriptionStaff'}
SKIPPED_CONTEXTS = {'Lyrics', 'ChordNames', 'FiguredBass', 'TabStaff', 'TabVoice', 'NoteNames', 'Dynamics', 'FretBoards'}


class Pitch:
    __slots__ = ('step', 'octave', 'alter')

    def __init__(self, step, octave, alter):
        self.step, self.octave, self.alter = step, octave, alter

    def midi(self):
        return 48 + 12 * self.octave + SEMIS[self.step] + int(self.alter)

    def diatonic(self):
        return self.octave * 7 + self.step


class Scanner:
    def __init__(self, text, path=None):
        self.s = self.strip_comments(text)
        self.i = 0
        self.path = path

    @staticmethod
    def strip_comments(t):
        out, i, n = [], 0, len(t)
        while i < n:
            c = t[i]
            if c == '"':
                j = i + 1
                while j < n and t[j] != '"':
                    j += 2 if t[j] == '\\' else 1
                out.append(t[i:j + 1]); i = j + 1
            elif t.startswith('%{', i):
                j = t.find('%}', i + 2)
                i = n if j < 0 else j + 2
                out.append(' ')
            elif c == '%':
                j = t.find('\n', i)
                i = n if j < 0 else j
            else:
                out.append(c); i += 1
        return ''.join(out)

    def ws(self):
        while self.i < len(self.s) and self.s[self.i].isspace():
            self.i += 1

    def peek(self, k=1):
        self.ws()
        return self.s[self.i:self.i + k]

    def eof(self):
        self.ws()
        return self.i >= len(self.s)

    def take(self, lit):
        self.ws()
        if self.s.startswith(lit, self.i):
            self.i += len(lit)
            return True
        return False

    def word(self):
        self.ws()
        m = re.compile(r"[A-Za-z][A-Za-z0-9_\-]*").match(self.s, self.i)
        if not m:
            return None
        self.i = m.end()
        return m.group(0)

    def command(self):
        self.ws()
        m = re.compile(r"\\([A-Za-z][A-Za-z0-9_\-]*)").match(self.s, self.i)
        if not m:
            return None
        self.i = m.end()
        return m.group(1)

    def string(self):
        self.ws()
        if self.s[self.i:self.i + 1] != '"':
            return None
        j = self.i + 1
        while j < len(self.s) and self.s[j] != '"':
            j += 2 if self.s[j] == '\\' else 1
        v = self.s[self.i + 1:j]
        self.i = j + 1
        return v

    def number(self):
        self.ws()
        m = re.compile(r"-?\d+(?:\.\d+)?").match(self.s, self.i)
        if not m:
            return None
        self.i = m.end()
        return m.group(0)

    def balanced(self, open_='{', close='}'):
        """Skips a balanced block starting at the next open_ (strings respected)."""
        self.ws()
        assert self.s[self.i] == open_, (self.s[self.i:self.i + 40], self.path)
        depth, j = 0, self.i
        while j < len(self.s):
            c = self.s[j]
            if c == '"':
                j += 1
                while j < len(self.s) and self.s[j] != '"':
                    j += 2 if self.s[j] == '\\' else 1
            elif c == open_:
                depth += 1
            elif c == close:
                depth -= 1
                if depth == 0:
                    body = self.s[self.i + 1:j]
                    self.i = j + 1
                    return body
            j += 1
        raise ValueError('unbalanced ' + open_)

    def scheme(self):
        """Skips one Scheme expression after '#'."""
        self.ws()
        assert self.s[self.i] == '#'
        self.i += 1
        while self.s[self.i] in "#'`$":
            self.i += 1
        c = self.s[self.i]
        if c == '(':
            return self.balanced('(', ')')
        if c == '"':
            return self.string()
        if c == '{':
            j = self.s.find('#}', self.i)
            v = self.s[self.i + 1:j]
            self.i = j + 2
            return v
        m = re.compile(r"[^\s(){}\"]+").match(self.s, self.i)
        self.i = m.end() if m else self.i + 1
        return m.group(0) if m else ''

    def value(self):
        """Skips a value: scheme, string, number, markup, block, or word."""
        self.ws()
        c = self.s[self.i:self.i + 1]
        if c == '#':
            return self.scheme()
        if c == '"':
            return self.string()
        if c == '{':
            return self.balanced()
        if self.s.startswith('\\markup', self.i):
            self.command()
            return self.markup()
        if re.match(r"-?\d", self.s[self.i:self.i + 2]):
            return self.number()
        if c == '\\':
            return self.command()
        return self.word()

    def markup(self):
        self.ws()
        c = self.s[self.i:self.i + 1]
        if c == '{':
            return self.balanced()
        if c == '"':
            return self.string()
        if c == '#':
            return self.scheme()
        if c == '\\':
            # a markup command and its arguments: skip until a block or string closes it
            self.command()
            return self.markup()
        return self.word()


# ---- music tree -------------------------------------------------------------------------------------------------
# Nodes: ('seq', [..]) ('par', [[..branch..], ..]) ('note', pitches, dur, tie, rel) ('rest', dur)
# ('repeat', kind, n, body, alts) ('scale', frac, body) ('relative', ref, body) ('transpose', semis, body)
# ('ctx', kind, name, body) ('var', name) ('grace', body) ('tempo', bpm)


class Parser:
    def __init__(self, path):
        self.path = Path(path)
        text = self.path.read_text(encoding='utf-8', errors='replace')
        self.sc = Scanner(self.expand_includes(text, self.path.parent), path)
        self.vars = {}
        self.functions = {}
        self.scores = []
        self.default_dur = F(1, 4)
        self.english = '\\language "english"' in text or 'english.ly' in text
        self.deutsch = '\\language "deutsch"' in text or 'deutsch.ly' in text
        self.italiano = bool(re.search(r'\\language\s+"(italiano|francais|español|espanol)"|(italiano|francais|espanol)\.ly', text))
        v = re.search(r'\\version\s+"(\d+)\.(\d+)', text)
        self.version = (int(v.group(1)), int(v.group(2))) if v else (2, 18)
        self.last_chord = None

    def expand_includes(self, text, base, depth=0):
        def sub(m):
            name = m.group(1)
            p = base / name
            if depth < 6 and p.exists():
                return self.expand_includes(p.read_text(encoding='utf-8', errors='replace'), p.parent, depth + 1)
            return ' '
        return re.sub(r'\\include\s+"([^"]+)"', sub, text)

    # -- top level
    def parse(self):
        sc = self.sc
        while not sc.eof():
            c = sc.peek()
            if c == '\\':
                save = sc.i
                cmd = sc.command()
                if cmd in ('header', 'paper', 'layout', 'midi'):
                    sc.balanced()
                elif cmd in ('version', 'include', 'language'):
                    sc.string()
                elif cmd == 'score':
                    self.scores.append(self.score_block())
                elif cmd in ('book', 'bookpart'):
                    body = sc.balanced()
                    sub = Parser.__new__(Parser)
                    sub.__dict__.update(self.__dict__)
                    sub.sc = Scanner(body, self.path)
                    sub.scores = self.scores
                    sub.parse()
                elif cmd in ('pointAndClickOff', 'pointAndClickOn'):
                    pass
                else:
                    sc.i = save
                    self.scores.append({'music': self.music(), 'midi': False, 'unfold': False, 'bpm': None})
            elif c == '#':
                sc.scheme()
            elif c in '{<':
                self.scores.append({'music': self.music(), 'midi': False, 'unfold': False, 'bpm': None})
            else:
                name = sc.word()
                if name is None:
                    raise ValueError(f'unexpected {sc.s[sc.i:sc.i + 40]!r} in {self.path}')
                while sc.take('.'):
                    sc.word()
                if sc.take('='):
                    sc.ws()
                    ch = sc.s[sc.i]
                    if ch in '{<\\':
                        save = sc.i
                        cmd = sc.command() if ch == '\\' else None
                        if cmd in ('markup', 'markuplist'):
                            sc.markup()
                        elif cmd in ('lyricmode', 'lyrics', 'chordmode', 'figuremode', 'drummode'):
                            sc.balanced()
                        elif cmd == 'header' or cmd == 'paper' or cmd == 'layout':
                            sc.balanced()
                        else:
                            sc.i = save
                            self.vars[name] = self.music()
                    else:
                        # A music function defined in Scheme (an incipit, a layout helper): note how many arguments
                        # it takes, so that a call skips them. Its body is not interpreted and nothing it gets sounds.
                        m = re.match(r"#\(define-music-function\s*\(([^)]*)\)\s*\(([^)]*)\)", sc.s[sc.i:sc.i + 400])
                        start = sc.i
                        sc.value()
                        if m:
                            params = [x for x in m.group(1).split() if x not in ('parser', 'location')]
                            types = m.group(2).split()
                            body = sc.s[start:sc.i]
                            # A music argument sounds if the function hands it back; one that only goes into a
                            # score drawn as a markup (an incipit) does not.
                            shown = 'make-score' in body or '#:score' in body
                            self.functions[name] = [
                                ('music' if 'music' in ty else 'value', 'music' in ty and not shown)
                                for _, ty in zip(params, types + ['ly:music?'] * len(params))
                            ]
        return self

    def score_block(self):
        body = self.sc.balanced()
        sub = Scanner(body, self.path)
        outer, self.sc = self.sc, sub
        score = {'music': None, 'midi': False, 'unfold': False, 'bpm': None}
        while not sub.eof():
            save = sub.i
            cmd = sub.command() if sub.peek() == '\\' else None
            if cmd in ('layout', 'header', 'paper'):
                sub.balanced()
            elif cmd == 'midi':
                score['midi'] = True
                block = sub.balanced()
                m = re.search(r'\\tempo\s+(\d+)\s*\.?\s*=\s*(\d+)', block) or re.search(r'\\tempo[^=]*?(\d+)\s*=\s*(\d+)', block)
                if m:
                    score['bpm'] = int(m.group(2)) * 4 / int(m.group(1))
                m = re.search(r'ly:make-moment\s+(\d+)\s+(\d+)', block)
                if m and not score['bpm']:
                    score['bpm'] = int(m.group(1)) * 4 / int(m.group(2))
            elif cmd == 'unfoldRepeats':
                score['unfold'] = True
            else:
                sub.i = save
                if score['music'] is None:
                    score['music'] = self.music()
                else:
                    self.music()
        self.sc = outer
        return score

    # -- music
    def music(self):
        sc = self.sc
        sc.ws()
        if sc.take('<<'):
            return self.par()
        if sc.take('{'):
            return ('seq', self.seq_items('}'))
        save = sc.i
        cmd = sc.command() if sc.peek() == '\\' else None
        if cmd is None:
            sc.i = save
            return self.event()
        return self.cmd_music(cmd, save)

    def seq_items(self, end):
        items = []
        sc = self.sc
        while not sc.take(end):
            if sc.eof():
                raise ValueError('unterminated sequence in ' + str(self.path))
            m = self.item()
            if m is not None:
                items.append(m)
        return items

    def par(self):
        branches, cur = [], []
        sc = self.sc
        while True:
            if sc.take('>>'):
                break
            if sc.take('\\\\'):
                branches.append(('seq', cur)); cur = []
                continue
            m = self.item()
            if m is not None:
                cur.append(m)
        if branches:
            branches.append(('seq', cur))
            return ('par', branches, True)
        return ('par', cur, False)

    def item(self):
        """One element of a sequence: music, or something to skip (returns None)."""
        sc = self.sc
        sc.ws()
        c = sc.s[sc.i]
        if c in '|~()[]':
            sc.i += 1
            return None
        if c == '#':
            sc.scheme()
            return None
        if re.match(r"\\(\[|\]|\d)", sc.s[sc.i:sc.i + 2]):
            sc.i += 2
            return None
        if sc.s.startswith('\\(', sc.i) or sc.s.startswith('\\)', sc.i) or sc.s.startswith('\\!', sc.i) or sc.s.startswith('\\<', sc.i) or sc.s.startswith('\\>', sc.i):
            sc.i += 2
            return None
        if c in '-^_' and sc.i + 1 < len(sc.s) and not sc.s[sc.i + 1].isspace():
            self.post_event()
            return None
        if c == '\\' and sc.s[sc.i + 1:sc.i + 2] == '\\':
            raise ValueError('voice separator outside << >> in ' + str(self.path))
        return self.music()

    def cmd_music(self, cmd, save):
        sc = self.sc
        if cmd in ('relative',):
            sc.ws()
            ref = None
            if sc.s[sc.i] not in '{<\\':
                ref = self.pitch()
            return ('relative', ref, self.music())
        if cmd == 'fixed':
            ref = self.pitch()
            return ('fixed', ref, self.music())
        if cmd == 'transpose':
            a, b = self.pitch(), self.pitch()
            return ('transpose', b.midi() - a.midi(), self.music())
        if cmd in ('new', 'context'):
            kind = sc.word()
            name = None
            if sc.take('='):
                name = sc.string() or sc.word()
            if sc.peek(5) == '\\with':
                sc.command(); sc.balanced()
            if kind in SKIPPED_CONTEXTS:
                if kind == 'Lyrics' and sc.peek(9) == '\\lyricsto':
                    sc.command(); sc.value()
                nxt = sc.peek(9)
                if nxt[:1] in '{<' or (nxt[:1] == '\\' and not re.match(r"\\(new|context)\b", nxt)):
                    self.skip_music()
                return None
            return ('ctx', kind, name, self.music())
        if cmd == 'repeat':
            kind = sc.string() or sc.word()
            n = int(sc.number())
            body = self.music()
            alts = []
            if sc.peek(12) == '\\alternative':
                sc.command()
                sc.take('{')
                while not sc.take('}'):
                    alts.append(self.music())
            return ('repeat', kind, n, body, alts)
        if cmd == 'times':
            frac = self.fraction()
            return ('scale', frac, self.music())
        if cmd == 'tuplet':
            frac = self.fraction()
            if re.match(r"\s*\d", sc.s[sc.i:sc.i + 4]):
                self.duration()
            return ('scale', 1 / frac, self.music())
        if cmd == 'scaleDurations':
            sc.ws()
            if sc.s[sc.i] == '#':
                t = sc.scheme()
                m = re.search(r'(\d+)\s*\.\s*(\d+)|(\d+)\s+(\d+)', t)
                frac = F(int(m.group(1) or m.group(3)), int(m.group(2) or m.group(4)))
            else:
                frac = self.fraction()
            return ('scale', frac, self.music())
        if cmd in ('grace', 'acciaccatura', 'appoggiatura', 'slashedGrace'):
            return ('grace', self.music())  # takes no time, but moves the \\relative reference
        if cmd == 'afterGrace':
            sc.ws()
            if re.match(r"\d", sc.s[sc.i]):
                self.fraction()
            main = self.music()
            return ('seq', [main, ('grace', self.music())])
        if cmd in ('partcombine', 'partCombine'):
            return ('par', [self.music(), self.music()], False)
        if cmd in ('tag', 'keepWithTag', 'removeWithTag'):
            sc.value()
            return self.music()
        if cmd in ('addlyrics', 'lyricmode', 'lyrics', 'chordmode', 'chords', 'figuremode', 'figures', 'drummode', 'lyricsto'):
            if cmd == 'lyricsto':
                sc.value()
                self.music()
                return None
            self.skip_music()
            return None
        if cmd == 'skip':
            sc.ws()
            return ('rest', self.duration())
        if cmd == 'tempo':
            sc.ws()
            if sc.s[sc.i] == '"':
                sc.string()
            elif sc.s.startswith('\\markup', sc.i):
                sc.command(); sc.markup()
            m = re.compile(r"\s*(\d+)(\.*)\s*=\s*(\d+)(?:\s*-\s*\d+)?").match(sc.s, sc.i)
            if m:
                sc.i = m.end()
                beat = F(1, int(m.group(1))) * (F(3, 2) if m.group(2) else 1)
                return ('tempo', float(int(m.group(3)) * beat * 4))
            return None
        if cmd in self.vars:
            return ('var', cmd)
        if cmd in self.functions:
            kept = []
            for kind, sounds in self.functions[cmd]:
                if kind == 'music':
                    m = self.music()
                    sounds and m is not None and kept.append(m)
                else:
                    sc.value()
            return ('seq', kept) if kept else None
        if cmd == 'unfoldRepeats':
            return ('unfold', self.music())
        if cmd == 'transposition':
            return ('transposition', self.pitch().midi() - 60)
        if cmd == 'simultaneous':
            sc.take('{')
            return ('par', self.seq_items('}'), False)
        if cmd == 'sequential':
            return self.music()
        if cmd == 'change':
            sc.word(); sc.take('='); sc.value()
            return None
        self.skip_command(cmd)
        return None

    def skip_command(self, cmd):
        sc = self.sc
        if cmd in ('override', 'set'):
            sc.ws()
            while not sc.take('='):
                if sc.peek() == '#':
                    sc.scheme()
                else:
                    sc.i += 1
            sc.value()
        elif cmd in ('revert', 'unset'):
            self.skip_path()
        elif cmd in ('tweak',):
            self.skip_path(); sc.value()
        elif cmd == 'once' or cmd == 'temporary':
            c = sc.command()
            if c:
                self.skip_command(c)
        elif cmd == 'key':
            self.pitch(); sc.command()
        elif cmd == 'time':
            sc.ws()
            m = re.compile(r"[\d,\s]*\d+\s*/\s*\d+").match(sc.s, sc.i)
            if m:
                sc.i = m.end()
        elif cmd in ('clef', 'bar', 'mark', 'label', 'ottava', 'instrumentSwitch', 'shape'):
            sc.ws()
            if sc.s.startswith('\\default', sc.i):
                sc.command()
            else:
                sc.value()
        elif cmd in ('markup', 'markuplist'):
            sc.markup()
        elif cmd == 'partial':
            sc.ws(); self.duration()
        elif cmd in ('numericTimeSignature', 'defaultTimeSignature'):
            pass
        elif cmd in ('header', 'layout', 'paper', 'midi', 'with'):
            sc.balanced()
        elif sc.peek() == '"':
            sc.string()  # a command with a text argument, e.g. \stringNumberSpanner "2"
        # everything else: articulations, dynamics, \voiceOne, \stemUp... take no arguments

    def skip_path(self):
        sc = self.sc
        while True:
            sc.ws()
            if sc.peek() == '#' and sc.s[sc.i + 1:sc.i + 2] == "'":
                sc.scheme()
                continue
            m = re.compile(r"[A-Za-z][A-Za-z0-9\-]*(?:\.[A-Za-z][A-Za-z0-9\-]*)*").match(sc.s, sc.i)
            if m and not NOTE_RE.fullmatch(m.group(0)):
                sc.i = m.end()
                continue
            break

    def skip_music(self):
        sc = self.sc
        sc.ws()
        if sc.s[sc.i] == '{':
            sc.balanced()
        elif sc.s.startswith('<<', sc.i):
            depth, j = 0, sc.i
            while j < len(sc.s):
                if sc.s.startswith('<<', j):
                    depth += 1; j += 2; continue
                if sc.s.startswith('>>', j):
                    depth -= 1; j += 2
                    if depth == 0:
                        break
                    continue
                j += 1
            sc.i = j
        elif sc.s[sc.i] == '\\':
            sc.command()

    def note_re(self):
        if self.italiano:
            return ITALIANO_RE
        if self.english:
            return ENGLISH_RE
        return DEUTSCH_RE if self.deutsch else NOTE_RE

    def fraction(self):
        sc = self.sc
        sc.ws()
        m = re.compile(r"(\d+)\s*/\s*(\d+)").match(sc.s, sc.i)
        sc.i = m.end()
        return F(int(m.group(1)), int(m.group(2)))

    def pitch(self):
        sc = self.sc
        sc.ws()
        m = self.note_re().match(sc.s, sc.i)
        if not m:
            raise ValueError(f'pitch expected at {sc.s[sc.i:sc.i + 30]!r} in {self.path}')
        sc.i = m.end()
        if self.italiano:
            step, acc, alter = SOLFEGE[m.group(1)], None, {'dd': 2, 'd': 1, 'bb': -2, 'b': -1, None: 0}[m.group(2)]
            return self._octaves(Pitch(step, 0, alter))
        step = 6 if m.group(1) == 'h' else STEPS[m.group(1)]
        acc = m.group(2)
        if self.deutsch and m.group(1) == 'b' and not acc:
            acc = 'es'  # German b is B flat; h is B
        if self.english:
            alter = acc.count('s') + 2 * acc.count('x') - acc.count('f') + acc.count('sharp') - acc.count('flat')
        else:
            alter = acc.count('is') - acc.count('es') - (1 if acc.replace('is', '').replace('es', '') == 's' else 0)
            if acc and acc[0] == 's' and not acc.startswith('is'):  # 'as', 'es' style
                alter = -1 - acc[1:].count('es')
        return self._octaves(Pitch(step, 0, alter))

    def _octaves(self, p):
        sc = self.sc
        octs = 0
        while sc.i < len(sc.s) and sc.s[sc.i] in "',":
            octs += 1 if sc.s[sc.i] == "'" else -1
            sc.i += 1
        while sc.i < len(sc.s) and sc.s[sc.i] in '!?':
            sc.i += 1
        if sc.s[sc.i:sc.i + 1] == '=':  # octave check: skip
            sc.i += 1
            while sc.i < len(sc.s) and sc.s[sc.i] in "',":
                sc.i += 1
        p.octave = octs
        return p

    def duration(self, required=False):
        sc = self.sc
        j = sc.i
        while j < len(sc.s) and sc.s[j] in ' \t\n':
            j += 1
        if j > sc.i and j < len(sc.s) and sc.s[j].isdigit():
            sc.i = j  # 'b 2' is b2
        m = DUR_RE.match(sc.s, sc.i)
        if not m.group(1):
            if m.group(3):
                sc.i = m.end()
                return self.default_dur * self.mult(m.group(3))
            return self.default_dur
        sc.i = m.end()
        base = {'\\breve': F(2), '\\longa': F(4), '\\maxima': F(8)}.get(m.group(1)) or F(1, int(m.group(1)))
        d, add = base, base
        for _ in m.group(2):
            add /= 2
            d += add
        self.default_dur = d
        return d * self.mult(m.group(3))

    @staticmethod
    def mult(s):
        r = F(1)
        for a, b in re.findall(r"\*(\d+)(?:/(\d+))?", s):
            r *= F(int(a), int(b or 1))
        return r

    def post_event(self):
        """Skips articulations, fingerings, text, ties and slurs after a note. Returns True if a tie was found."""
        sc = self.sc
        tie = False
        while sc.i < len(sc.s):
            c = sc.s[sc.i]
            if c.isspace():
                j = sc.i
                while j < len(sc.s) and sc.s[j].isspace():
                    j += 1
                if j < len(sc.s) and (sc.s[j] == '~' or (sc.s[j] in '-^_' and j + 1 < len(sc.s) and sc.s[j + 1] in '.->^+!_|"\\0123456789(')):
                    sc.i = j
                    continue
                if sc.s.startswith('\\', j) and re.match(r"\\(p|pp|ppp|f|ff|fff|mf|mp|sf|sfz|fp|rfz|staccato|accent|fermata|tenuto|marcato|trill|prall|mordent|turn|upbow|downbow|espressivo|portato|staccatissimo|arpeggio|glissando|startTrillSpan|stopTrillSpan|sustainOn|sustainOff|sostenutoOn|sostenutoOff|cresc|decresc|dim|endcresc|enddecresc|enddim|breathe|laissezVibrer|repeatTie|flageolet|thumb|open|stopped|snappizzicato|segno|coda|varcoda|shortfermata|longfermata|verylongfermata|reverseturn|prallprall|lineprall|upprall|downprall|signumcongruentiae|halfopen|lheel|rheel|ltoe|rtoe|harmonic|<|>|!|\(|\)|\[|\])(?![A-Za-z])", sc.s[j:]):
                    sc.i = j
                    continue
                return tie
            if c == '~':
                tie = True; sc.i += 1; continue
            if c in '()[]':
                sc.i += 1; continue
            if c == ':':
                sc.i += 1
                while sc.i < len(sc.s) and sc.s[sc.i].isdigit():
                    sc.i += 1
                continue
            if c in '-^_':
                sc.i += 1
                d = sc.s[sc.i:sc.i + 1]
                if d == '"':
                    sc.string()
                elif d == '\\':
                    if sc.s.startswith('\\markup', sc.i):
                        sc.command(); sc.markup()
                    elif sc.s.startswith('\\tweak', sc.i):
                        sc.command(); self.skip_path(); sc.value(); self.post_event()
                    else:
                        cmd = sc.command()
                        if cmd is None:
                            sc.i += 1
                elif d == '#':
                    sc.scheme()
                else:
                    sc.i += 1
                    while sc.i < len(sc.s) and sc.s[sc.i].isdigit():
                        sc.i += 1
                continue
            if c == '\\':
                m = re.compile(r"\\(\(|\)|<|>|!|\[|\])").match(sc.s, sc.i)
                if m:
                    sc.i = m.end(); continue
                m = re.compile(r"\\([A-Za-z]+)").match(sc.s, sc.i)
                if m and m.group(1) in ('p', 'pp', 'ppp', 'pppp', 'f', 'ff', 'fff', 'ffff', 'mf', 'mp', 'sf', 'sff', 'sfz', 'sp', 'spp', 'fp', 'rfz', 'cresc', 'decresc', 'dim', 'endcresc', 'enddecresc', 'enddim', 'staccato', 'accent', 'fermata', 'tenuto', 'marcato', 'trill', 'prall', 'mordent', 'turn', 'upbow', 'downbow', 'espressivo', 'portato', 'staccatissimo', 'arpeggio', 'glissando', 'startTrillSpan', 'stopTrillSpan', 'sustainOn', 'sustainOff', 'sostenutoOn', 'sostenutoOff', 'breathe', 'laissezVibrer', 'repeatTie', 'flageolet', 'thumb', 'open', 'stopped', 'snappizzicato', 'segno', 'coda', 'shortfermata', 'longfermata', 'reverseturn', 'prallprall', 'harmonic', 'startGroup', 'stopGroup', 'noBeam', 'rest'):
                    sc.i = m.end()
                    if m.group(1) == 'rest':
                        return 'rest'
                    continue
                return tie
            return tie
        return tie

    def event(self):
        sc = self.sc
        sc.ws()
        c = sc.s[sc.i]
        if c == '<' and sc.s[sc.i + 1] != '<':
            sc.i += 1
            pitches = []
            while not sc.take('>'):
                sc.ws()
                if sc.s[sc.i] in '-^_':
                    sc.i += 1; sc.value() if sc.s[sc.i] in '"#\\' else sc.i.__add__(0)
                    while sc.s[sc.i].isdigit() or sc.s[sc.i] in '.->^+!_|':
                        sc.i += 1
                    continue
                if sc.s[sc.i] == '\\':
                    if sc.command() is None:
                        sc.i += 2  # a string number such as \3
                    continue
                if sc.s[sc.i] == '~':
                    sc.i += 1; continue
                pitches.append(self.pitch())
            dur = self.duration()
            tie = self.post_event()
            self.last_chord = pitches
            return ('note', pitches, dur, tie is True, 'rest' == tie)
        if c == 'q' and not re.match(r"q[A-Za-z]", sc.s[sc.i:sc.i + 2]):
            sc.i += 1
            dur = self.duration()
            tie = self.post_event()
            return ('note', [Pitch(p.step, p.octave, p.alter) for p in (self.last_chord or [])], dur, tie is True, False, 'q')
        if c in 'rsR' and not re.match(r"[rsR][A-Za-z]", sc.s[sc.i:sc.i + 2]):
            sc.i += 1
            dur = self.duration()
            self.post_event()
            return ('rest', dur)
        m = self.note_re().match(sc.s, sc.i)
        if m:
            p = self.pitch()
            dur = self.duration()
            tie = self.post_event()
            if tie == 'rest':
                return ('note', [p], dur, False, True)  # a pitched rest: silent, but it moves the \\relative reference
            self.last_chord = [p]
            return ('note', [p], dur, tie is True, False)
        w = sc.word()
        if w is not None:
            return None  # a stray word (e.g. a lyric or a context property); ignore
        raise ValueError(f'cannot read {sc.s[sc.i:sc.i + 40]!r} in {self.path}')


# ---- evaluation ---------------------------------------------------------------------------------------------------

class Ev:
    def __init__(self, parser, unfold):
        self.p = parser
        self.unfold = unfold
        self.events = []  # [start, dur, midi, part]
        self.parts = {}
        self.ties = {}  # (part, voice, pitch) -> event index awaiting a tie
        self.bpm = None
        self.voice_n = 0
        self.part_offset = {}

    def part_id(self, kind, name):
        key = name or f'{kind}#{len(self.parts)}'
        if key not in self.parts:
            self.parts[key] = len(self.parts)
        return self.parts[key]

    def run(self, node, t, st):
        """st: dict(part, voice, rel (Pitch or None), mode ('abs'|'rel'), scale, transpose). Returns end time."""
        if node is None:
            return t
        k = node[0]
        if k == 'seq':
            for n in node[1]:
                t = self.run(n, t, st)
            return t
        if k == 'par':
            ends = [t]
            if node[2]:  # << a \\ b >>: voices on one staff
                for i, b in enumerate(node[1]):
                    self.voice_n += 1
                    s2 = dict(st, voice=self.voice_n)
                    ends.append(self.run(b, t, s2))
                    if s2.get('rel') is not None and i == 0:
                        pass
            else:
                for b in node[1]:
                    self.voice_n += 1
                    s2 = dict(st, voice=self.voice_n)
                    ends.append(self.run(b, t, s2))
            return max(ends)
        if k == 'ctx':
            kind, name, body = node[1], node[2], node[3]
            if kind in STAVES or kind == 'Staff':
                self.voice_n += 1
                st = dict(st, part=self.part_id(kind, name), voice=self.voice_n, staffed=True)
            elif kind.endswith('Voice'):
                self.voice_n += 1
                st = dict(st, voice=self.voice_n)
                if not st.get('staffed'):  # a voice outside any staff gets a staff of its own, as in LilyPond
                    st = dict(st, part=self.part_id('Staff', f'voice:{name or self.voice_n}'), staffed=True)
            return self.run(body, t, st)
        if k == 'transposition':
            self.part_offset[st.get('part', 0)] = node[1]
            return t
        if k == 'transpose':
            return self.run(node[2], t, dict(st, transpose=st.get('transpose', 0) + node[1]))
        if k == 'scale':
            return self.run(node[2], t, dict(st, scale=st.get('scale', F(1)) * node[1]))
        if k == 'unfold':
            u = self.unfold
            self.unfold = True
            t = self.run(node[1], t, st)
            self.unfold = u
            return t
        if k == 'grace':
            return t
        if k == 'tempo':
            if self.bpm is None:
                self.bpm = node[1]
            return t
        if k == 'repeat':
            kind, n, body, alts = node[1], node[2], node[3], node[4]
            if kind in ('unfold',) or (self.unfold and kind in ('volta', 'percent', 'tremolo')) or kind == 'tremolo':
                for i in range(n):
                    t = self.run(body, t, st)
                    if alts:
                        t = self.run(alts[max(0, i - (n - len(alts)))], t, st)
                return t
            t = self.run(body, t, st)
            for a in alts:
                t = self.run(a, t, st)
            return t
        if k == 'rest':
            return t + node[1] * st.get('scale', F(1))
        if k == 'note':
            pitches, dur, tie = node[1], node[2], node[3]
            d = dur * st.get('scale', F(1))
            if node[4]:
                return t + d
            resolved = pitches
            part = st.get('part', 0)
            voice = st.get('voice', 0)
            for p in resolved:
                midi = p.midi() + st.get('transpose', 0)
                key = (part, voice, midi)
                idx = self.ties.pop(key, None)
                if idx is not None and self.events[idx][0] + self.events[idx][1] == t:
                    self.events[idx][1] += d
                else:
                    self.events.append([t, d, midi, part])
                    idx = len(self.events) - 1
                if tie:
                    self.ties[key] = idx
            return t + d
        raise ValueError('unknown node ' + str(k))


def resolve(parser, node, box=None, fixed=None, cx=None):
    """Turns relative and fixed pitches into absolute ones, walking the music in written order (LilyPond resolves
    \\relative before repeats are unfolded, so a repeated passage starts from the same octave each time).
    Variables are inlined. Returns a tree without 'relative', 'fixed' or 'var' nodes."""
    cx = cx if cx is not None else {'lastq': []}
    if node is None:
        return None
    k = node[0]
    r = lambda n, b=box, f=fixed: resolve(parser, n, b, f, cx)
    if k == 'seq':
        return ('seq', [r(n) for n in node[1]])
    if k == 'par':
        return ('par', [r(n) for n in node[1]], node[2])
    if k == 'ctx':
        return ('ctx', node[1], node[2], r(node[3]))
    if k == 'var':
        return r(parser.vars[node[1]])
    if k == 'relative':
        ref = node[1]
        if ref is None:
            ref = Pitch(0, 1, 0) if parser.version < (2, 18) else Pitch(3, 0, 0)
        return r(node[2], {'p': Pitch(ref.step, ref.octave, ref.alter)}, None)
    if k == 'fixed':
        return r(node[2], None, node[1])
    if k in ('transpose', 'scale'):
        return (k, node[1], r(node[2]))
    if k in ('unfold', 'grace'):
        return (k, r(node[1]))
    if k == 'repeat':
        body = r(node[3])
        return ('repeat', node[1], node[2], body, [r(a) for a in node[4]])
    if k == 'note':
        if len(node) > 5 and node[5] == 'q':
            return ('note', [Pitch(p.step, p.octave, p.alter) for p in cx['lastq']], node[2], node[3], node[4])
        out = []
        for p in node[1]:
            if box is not None:
                base = box['p']
                best = None
                for oo in (base.octave - 1, base.octave, base.octave + 1):
                    dist = (oo * 7 + p.step) - base.diatonic()
                    if best is None or abs(dist) < abs(best[1]):
                        best = (oo, dist)
                q = Pitch(p.step, best[0] + p.octave, p.alter)
                box['p'] = q  # within a chord each note is relative to the one before
                out.append(q)
            elif fixed is not None:
                out.append(Pitch(p.step, fixed.octave + p.octave, p.alter))
            else:
                out.append(p)
        if box is not None and out:
            box['p'] = out[0]  # after a chord, the reference is its first note
        if not node[4]:
            cx['lastq'] = out
        return ('note', out, node[2], node[3], node[4])
    return node


def read_score(path, unfold=None, which=None):
    """Returns (parts, bpm): parts is a list of lists of (start_beats, dur_beats, pitch), beats = quarter notes."""
    p = Parser(path).parse()
    scores = [s for s in p.scores if s['music'] is not None]
    midi = [s for s in scores if s['midi']]
    chosen = (midi or scores[-1:]) if which is None else [scores[which]]
    ev = Ev(p, False)
    t = F(0)
    for s in chosen:
        ev.unfold = s['unfold'] if unfold is None else unfold
        if ev.bpm is None and s['bpm']:
            ev.bpm = s['bpm']
        t = ev.run(resolve(p, s['music']), t, {'part': ev.part_id('Staff', '__default__') if not ev.parts else 0, 'voice': 0, 'rel': None})
    parts = [[] for _ in range(len(ev.parts) or 1)]
    for start, dur, pitch, part in ev.events:
        parts[part].append((float(start * 4), float(dur * 4), pitch + ev.part_offset.get(part, 0)))
    # two voices of one staff on the same note sound once, as in LilyPond's MIDI
    merged = []
    for x in parts:
        best = {}
        for st_, du, pi in x:
            if du > best.get((st_, pi), 0):
                best[(st_, pi)] = du
        merged.append(sorted((a, d, b) for (a, b), d in best.items()))
    parts = [x for x in merged if x]
    return parts, ev.bpm


if __name__ == '__main__':
    parts, bpm = read_score(sys.argv[1], unfold=True if '--unfold' in sys.argv else None)
    total = max((s + d for part in parts for s, d, _ in part), default=0)
    print(f'{len(parts)} parts, {sum(map(len, parts))} notes, {total:.1f} beats, bpm {bpm}')
