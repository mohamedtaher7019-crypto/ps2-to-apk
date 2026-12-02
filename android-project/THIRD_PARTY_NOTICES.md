# Third-Party Notices and Licenses

PS2 APK Builder does not bundle copyrighted PlayStation 2 BIOS files or game ROMs/ISOs.
When integrating the official open-source **Play!** emulator core (`https://github.com/jpd002/Play-`), the following license and third-party dependencies apply.

## Play! Emulator (2-Clause BSD License)

Repository: https://github.com/jpd002/Play-

```text
Copyright (c) 2006-2026, Jean-Philip Desjardins
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

* Redistributions of source code must retain the above copyright notice,
  this list of conditions and the following disclaimer.

* Redistributions in binary form must reproduce the above copyright notice,
  this list of conditions and the following disclaimer in the documentation
  and/or other materials provided with the distribution.

THIS SOFTWARE IS PROVIDED BY THE AUTHOR AND CONTRIBUTORS ``AS IS'' AND
ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE
ARE DISCLAIMED. IN NO EVENT SHALL THE AUTHOR OR CONTRIBUTORS BE LIABLE FOR
ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

## Play! Git Submodules

- `deps/Dependencies` — https://github.com/jpd002/Play-Dependencies.git
- `deps/Framework` — https://github.com/jpd002/Play--Framework.git
- `deps/CodeGen` — https://github.com/jpd002/Play--CodeGen.git
- `deps/Nuanceur` — https://github.com/jpd002/Nuanceur.git
- `deps/libchdr` — https://github.com/jpd002/libchdr.git
- `deps/AltKit` — https://github.com/jpd002/AltKit.git

## BIOS Note

Play! implements a built-in High-Level Emulation (HLE) BIOS. External copyrighted Sony PS2 BIOS ROMs are not required and must not be bundled.
