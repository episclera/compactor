# Changelog

## 0.1.0 (2026-12-18)

### Features

* **cli:** add the circuit executable with help and exit codes ([8b9489a](https://github.com/episclera/compactor/commit/8b9489a7090614574e1911be95c4a26b08dfc795))
* **cli:** add compress, decompress and inspect commands ([04a31bb](https://github.com/episclera/compactor/commit/04a31bb7412b283393eb4e61811c0cb0a9659812))
* **cli:** add argument parser, friendly errors and atomic file io ([ec6cc80](https://github.com/episclera/compactor/commit/ec6cc80f1eb9cd2e634f1b4f678a30d46c2961fc))
* **core:** add streaming compression with a block-based format ([fa5853f](https://github.com/episclera/compactor/commit/fa5853fb1d347c527b865c1120ec79cbdb6cebbc))
* **core:** add compress, decompress and inspect public API ([db6b18c](https://github.com/episclera/compactor/commit/db6b18cfab8e6f925cfa1a657d5491117781bb5a))
* **core:** add self-describing container with CRC-32 checksum ([4c9fd07](https://github.com/episclera/compactor/commit/4c9fd07a6e2ae35feced409524d89bc99fdad36c))
* **core:** add LZ77 + adaptive range coder compression engine ([ee75a0a](https://github.com/episclera/compactor/commit/ee75a0a0d54cc84b9111ca213afae3fdec5ce4cc))
* **core:** add the english dictionary and base-N symbol codec ([7a4648e](https://github.com/episclera/compactor/commit/7a4648eb81199af8648945220144b0cb443cc92e))
* **core:** add format constants, friendly CircuitError and utf8 helpers ([41e1250](https://github.com/episclera/compactor/commit/41e1250513bb32abfd5b3006b742b616dc85eb3f))
* change algo ([9ae311c](https://github.com/episclera/compactor/commit/9ae311cd157cb3d1ae0ba7c1b7133fcb39541b87))
* Whitepaper ([6c0e798](https://github.com/episclera/compactor/commit/6c0e798e752e32682d9fb9d1e7be2f9c871b6453))

### Bug Fixes

* **core:** reject forged sizes before allocating memory when decoding ([163d894](https://github.com/episclera/compactor/commit/163d8942b3052abc2bc33c9062a22bef72284b30))
* **core:** report the checksum flag of streamed values in inspect ([f2cb35b](https://github.com/episclera/compactor/commit/f2cb35b92b9981c2380383da2e5c15628ba00511))

### Code Refactoring

* **cli:** rename the package to @compactor/cli and the command to compactor ([0403ff8](https://github.com/episclera/compactor/commit/0403ff807ad5ca89ed326fbc01d648bfa444e3a5))
* **core:** rename the package to @compactor/core ([0684a62](https://github.com/episclera/compactor/commit/0684a62c2397fef6d05b0ea9c1055ca98e5f9d98))
* **core:** share option validation across entry points ([a79cb0b](https://github.com/episclera/compactor/commit/a79cb0b65e2320d1f17dc6c0024fbb5fc22a9fcf))

### Documentation

* rename the readme to compactor ([26b1842](https://github.com/episclera/compactor/commit/26b1842c80781c6ac8d4e6f22eb5cf1278459d44))
* rename the docs site and blog to compactor ([1d8c9b3](https://github.com/episclera/compactor/commit/1d8c9b331ddfefe62ae65a0f7a269f7f584ddf7f))
* add the compactor logo, favicon and social card ([d0916a8](https://github.com/episclera/compactor/commit/d0916a8ed0c3f6e4a7a35592b59d084bc905dc2d))
* remove the try it button from the homepage hero ([dbe417b](https://github.com/episclera/compactor/commit/dbe417bbb92738756c22e9c1dcb68bc4890f9ab2))
* drop paste-safe wording across docs, help and examples ([4c1ad92](https://github.com/episclera/compactor/commit/4c1ad92aa9ce1bb0231efb3226999047e041634c))
* refocus the homepage tagline, cards and social card on size, speed and reliability ([ee35aeb](https://github.com/episclera/compactor/commit/ee35aeb2e1d5d611220a545254f2bcd5d584e9a9))
* lead with saving space, speed and reliability in package copy ([0d30f9e](https://github.com/episclera/compactor/commit/0d30f9e0fa09bb8c85bed976174abca581d23468))
* use a shrinking example value in readmes, help and jsdoc ([0b5edd1](https://github.com/episclera/compactor/commit/0b5edd1b1a677ff0af2d964729f2dfe9d0760eba))
* use an example value that actually shrinks ([3948d9d](https://github.com/episclera/compactor/commit/3948d9d7d0cb948b620cbc8879f40f9508660a7a))
* tighten homepage spacing and simplify the code example ([7d1eb93](https://github.com/episclera/compactor/commit/7d1eb9384e6eaa950bd651af49df480532393839))
* recolor the logo, social card and brand palette to the shared theme ([dc5f7ed](https://github.com/episclera/compactor/commit/dc5f7ed78a5f43b93c4b43b620454e7af1b92808))
* match portqueue's homepage, card and tab styles ([730168f](https://github.com/episclera/compactor/commit/730168f0a51b8e187346ae60e7dcb0ee7a993af8))
* adopt the portqueue design tokens and stylesheet ([27f67f3](https://github.com/episclera/compactor/commit/27f67f375edc4bc6b5925dc50012263567a42725))
* use the new tagline in package descriptions and READMEs ([52f9004](https://github.com/episclera/compactor/commit/52f9004e3123b8da9562ac45b63a6803e3d2d580))
* **core:** correct the url-safe output overhead to about 9% ([2c01567](https://github.com/episclera/compactor/commit/2c01567942725894ec4f205f866b2a6877c3c745))
* shorten the homepage feature cards ([bb4a94b](https://github.com/episclera/compactor/commit/bb4a94ba3077f91e41ed92d25a7ca0371594bdce))
* simplify the homepage hero, cards and code examples ([92a7b4c](https://github.com/episclera/compactor/commit/92a7b4c6278d78f7ff2a4c0719886ec6a0731da7))
* center team cards in the team grid ([9137e6c](https://github.com/episclera/compactor/commit/9137e6c998217f78c5b13a5a99a62277747cf7c7))
* link the playground without tripping the broken-anchor check ([411207d](https://github.com/episclera/compactor/commit/411207d72ec8c78bc6bf9fb57b979ad1be10575f))
* use a portable upload example in the streaming post ([8ad082a](https://github.com/episclera/compactor/commit/8ad082ac7246ba1b6d566af641ba3e05b8f11c76))
* add blog with three launch posts ([3e9a80a](https://github.com/episclera/compactor/commit/3e9a80aa32241f66cf0b783dd9e781f9295aab34))
* add cli, api reference, internals, faq and project pages ([8e5b1ab](https://github.com/episclera/compactor/commit/8e5b1ab52df5da6e8f9e8d4fee469777368e3422))
* add getting started and guides ([b0e96f3](https://github.com/episclera/compactor/commit/b0e96f3a973bd236f149ed72ef6fb35eef5a1eb8))
* use real cli output on the homepage ([b4f1dbe](https://github.com/episclera/compactor/commit/b4f1dbec362b9f7062801f89fc02a548eabb18ad))
* add homepage with live playground ([656bd53](https://github.com/episclera/compactor/commit/656bd53a87b2552f0b3a71c4c6e702f50f8a75a4))
* rewrite README for the implemented library ([45a52a6](https://github.com/episclera/compactor/commit/45a52a669c5459c662a319d1874f9b98bbbfe061))
* add package READMEs for core and cli ([f25af65](https://github.com/episclera/compactor/commit/f25af65ae5b6541d55b3fe1c56eab8ddc28c56b4))
* use a png social card for link previews ([7cd8650](https://github.com/episclera/compactor/commit/7cd865029167750f7a62785e3782b97e83474309))
* add CLAUDE.md with repo rules and design invariants ([0f618d1](https://github.com/episclera/compactor/commit/0f618d15458f903bceabf2c53b105afcc356264a))
* add circuit logo, favicon and social card ([76617ea](https://github.com/episclera/compactor/commit/76617ea4ae281140818e223d57c8b4555a0687c9))
* **examples:** add runnable examples and launchers ([b506242](https://github.com/episclera/compactor/commit/b506242d838efce1fa6c82e925bd1be9293fb990))
* add docusaurus site skeleton and circuit theme ([ab9385e](https://github.com/episclera/compactor/commit/ab9385efac1b2de3666fc73e8397d18f47386886))
* about files structure and format ([e1e2b2e](https://github.com/episclera/compactor/commit/e1e2b2ec0eb72ee8762176d11a525189f24508da))

### Styles

* **core:** satisfy prefer-const in container header parsing ([3deebc0](https://github.com/episclera/compactor/commit/3deebc011eb94ae939023a28d2ed437f651f4241))

### Tests

* **cli:** cover files, pipes, values and usage errors ([6740613](https://github.com/episclera/compactor/commit/67406139369861ea4dafa73a3dc9532277c67e33))
* **core:** cover codec, engine, container, api and streams ([cdab32c](https://github.com/episclera/compactor/commit/cdab32ce07d9f6efc27fbd7edffd2c8644ee583e))

### Build System

* rename workspaces to @compactor and patch vulnerable docs dependencies ([4f86ac7](https://github.com/episclera/compactor/commit/4f86ac7913b8573b479dbb4d8e04f325ce9173a0))
* add package-lock.json ([9184806](https://github.com/episclera/compactor/commit/9184806a145361169fce45ced9e6e6e1edc853ca))
* **docs:** drop the deprecated baseUrl for typescript 6 ([3030310](https://github.com/episclera/compactor/commit/30303106c0c903e4fdc6915ca91de285bd4debeb))
* typecheck cli against core sources and lint with zero warnings ([9984b4b](https://github.com/episclera/compactor/commit/9984b4b6cf9821b083bd4e344f7304e42abc24ad))

### Continuous Integration

* add pr-check and production workflows ([bdb2821](https://github.com/episclera/compactor/commit/bdb2821ae24e987afbc13713ee4024ac9d789548))
* add dependency-free release scripts ([53072de](https://github.com/episclera/compactor/commit/53072ded6f1228c9d4d6c44efa7a3d27a0dcdae6))

### Miscellaneous Chores

* keep generated docusaurus output out of prettier ([3e945e0](https://github.com/episclera/compactor/commit/3e945e0d7d0add93f31a22112792befd348ab343))
* add local scripts to run the cli, docs and round-trip reports ([21aed6d](https://github.com/episclera/compactor/commit/21aed6de39e63087a7dfb68a22fef617d6303305))
* add husky, lint-staged and commitlint git hooks ([564cc03](https://github.com/episclera/compactor/commit/564cc03d583d59aa25dd5c267de52f0cfc080ddc))
* **cli:** add @circuit/cli package configuration ([f845379](https://github.com/episclera/compactor/commit/f8453791fdd900a119d00b8cd8d66c4a60b53dd2))
* drop git hooks setup ([3ad4ad1](https://github.com/episclera/compactor/commit/3ad4ad1e11cec54af1fc1df600bef3a23ee16928))
* **core:** add @circuit/core package configuration ([538524b](https://github.com/episclera/compactor/commit/538524b4c1d76dc7b40be728dfbca2b05c6bcc6f))
* scaffold npm-workspaces monorepo with shared eslint config ([96f06b7](https://github.com/episclera/compactor/commit/96f06b74eba2a572e3ca9c6dde25129308c98033))
