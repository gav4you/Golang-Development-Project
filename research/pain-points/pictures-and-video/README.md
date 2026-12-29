# Pictures and video: the newer formats need C

Go reads and writes JPEG, PNG and GIF. Its extra package for WebP gets the colours of ordinary pictures wrong and can't write any. AVIF, HEIC from phones and video have no package from the Go team at all.

| Who can end it | How sure we are | Project |
|---|---|---|
| A project | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet. [Q-20](../../../lab/QUESTIONS.md#the-next-projects) on the board |

## 1. Who has this problem, and what does it cost them?

Programs that take in people's pictures: shops, forums, chats, planners. 15 of [50 popular projects](../popular-code) use Go's extra package for pictures.

**White comes back as grey.** [The check](checks/pictures_test.go) reads three WebP pictures of one colour each:

| Saved | Go reads |
|---|---|
| 255, 255, 255 (white) | 235, 235, 235 |
| 200, 30, 60 (red) | 190, 40, 67 |
| 16, 16, 16 (nearly black) | 30, 30, 30 |

That was [reported in 2020](https://github.com/golang/go/issues/40173) and is still open.

**No way to write WebP.** On 9 December 2026 the Go team [declined to add one](https://github.com/golang/go/issues/45121), a request with 251 votes, because it lacks the resources to maintain a good encoder. So a picture that has to be made smaller goes out as JPEG or PNG.

## 2. What do they use today, and how good is that?

- **The C libraries**, through cgo. They're fast and right, and bring [the trouble of C](../c-libraries).
- **A second program** next to the server, such as FFmpeg or ImageMagick. It has to be installed on every computer.
- **WebP encoders in pure Go.** The declined request names several.
- **[AVIF](https://pkg.go.dev/github.com/gen2brain/avif)**, as C code compiled to WebAssembly that runs inside the Go program.

We haven't tested any of them.

## 3. What is the smallest thing that would already help?

One package that reads WebP with the right colours and writes it, in pure Go. AVIF comes after that, and video last.

**First test.** 1,000 public WebP and AVIF pictures, read in Go and by the formats' own libraries, with every pixel compared.

## 4. Which result would make us stop?

- One of the packages that exist passes this test. Then it needs a page that says so, and no competitor.
- Pure Go takes more than five times as long as the C library.

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5: [their output](checks/results-2026-12-29.txt).
- The three pictures were made with Python's Pillow, by [this program](checks/testdata/make.py).
