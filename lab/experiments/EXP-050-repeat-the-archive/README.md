# EXP-050 Do the results of the notebook still come out?

| | |
|---|---|
| **Question** | Do the 66 kits in the archive give their recorded results on a computer that has never seen them, also with the Go that the notebook didn't have? |
| **Answer** | Yes, except for one finding: D13-002D and D13-002E predicted another start-up order than Go has. And one depends on the computer: EXP-029's faster 3D grid was faster in 6 of 6 rounds in December and on GitHub, and in 10 of 18 on a third computer |
| **Evidence** | Level 2: the same container on two computers, one in the cloud and [one of GitHub's](https://github.com/gav4you/Golang-Development-Project/actions/runs/51749841032) |
| **Decision** | The archive can be used, for what its kits claim. For the start-up order, [EXP-051](../EXP-051-start-up-order) counts from now on. Whoever chooses between the two grids has to measure them again, on a real graphics card |
| **Repeat it** | `bash run.sh` on Linux |
| **Date** | 25 December 2026 |
| **Next** | Q-11 |

The [archive](../../../archives/README.md) holds the experiments of 17 to 21 December 2026, EXP-007 to
EXP-049 and Division 13. Each kit has its programs and its recorded results. Nobody had repeated them
since they were published.

## Prediction

There was none, so this record can't say what was a surprise. Later experiments need one.

## Test

[run.sh](run.sh) builds a [container](Dockerfile) with the software that the kits name: Node 24.24.0,
Go 1.26.12, Python 3.12.16, and FFmpeg 7.1.6, Mesa 25.0.7, JavaScriptCore 2.54.3 and others from Debian's
archive of 20 December 2026. Everything is pinned. Then it takes the [91 steps](steps.tsv) one by one,
each in a fresh copy of its kit and without a network. A step fails if its output isn't the recorded one.

| Kind | Steps | What happens |
|---|---|---|
| again | 60 | The experiment runs from the start, and the kit compares |
| go | 22 | The parts that need Go. The notebook's computers had none |
| net | 4 | The parts that need the archived Chromium 143, or packages from the internet |
| saved | 3 | The recorded numbers are only calculated again. The same three kits have a step of the kind net or load |
| load | 2 | Speed, while film, 3D and requests run at the same time. They run alone at the end, and [load.py](load.py) says whether the finding came out again |

The kits bring their own cases that have to fail, such as damaged files, a page that uses WebAssembly,
and three compilers with known mistakes.

## Result

All 91 steps ran on both computers, and 89 gave the recorded result. The other two measure speed.

**A finding that doesn't hold**

- **Start-up order.** D13-002D had a model of Go's specification instead of Go. For its third program it
  predicted that the package `zeta` starts before `middle`, and D13-002E was built on that. Real Go starts
  `middle` first. The two steps of the kind go expect that now, so they fail if Go ever changes its mind.

**A finding that depends on the computer**

- **The faster grid.** EXP-029 draws a landscape with or without a list of its triangles. Without the
  list it was faster in 6 of 6 rounds, so it was recommended for the tests in a browser. On GitHub's
  computer it was again, in 6 of 6. On the one in the cloud it was in 3, 2 and 5 of 6, and there the
  rounds differ more from each other than the two ways do. That both give the same picture is confirmed.

**A finding that holds under a harder test**

- EXP-019 reads ten times per second while it draws. With one thread for both, 44 of 120 requests left
  at least 100 ms late in December, 79, 93 and 97 in three runs in the cloud, and 118 on GitHub. With a
  second thread it was none, every time.

**A check that failed now and then**

- EXP-015 stops two workers at the same moment, and its check expects one of them to be first. The
  [second run on GitHub](https://github.com/gav4you/Golang-Development-Project/actions/runs/51753062099)
  failed because of that, after four runs that had passed. On a busy computer the other worker was first
  in 11 of 32 tries. The finding is right, both workers stop. [helpers.sh](helpers.sh) sorts the two now,
  and a wrong result still fails.

**What had to be repaired first**

- **Five kits stopped at once**: D13-002K, L and M, and the Go parts of N and O. They compare a folder
  with one digest, and taking the private links out of the archive had changed two files in it. With
  the two original digests from [EDITS.csv](../../../archives/EDITS.csv), the expected one comes out
  exactly, so nothing else is different. [helpers.sh](helpers.sh) corrects the copies, and the archive
  stays as it is.
- **EXP-014 didn't name its Hebrew font.** With the one that Debian chooses, 924 widths of words differ by
  1 or 2 pixels, and all of its conclusions are the same. The step compares everything but these widths.
- **EXP-016 wrote down the version of SQLite**, 3.55.0. The container has 3.46.1, and everything else is equal.

## What this doesn't show

- That the findings are right. Most of the kits are about models, software that draws without a
  graphics card, and a network inside one computer. Repeating them shows only that nobody made a
  mistake in writing them down.
- What the kits' browser pages do. 17 experiments have one that no browser has opened, see Q-11.
- GoESM and GopherJS in Division 13. Its kits bring what those compilers made in December. Only EXP-030
  installs and runs all three compilers again.
- Speed on real devices.
