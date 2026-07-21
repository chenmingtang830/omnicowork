[//]: # (ob:4b684a9d)
# Contributing

[//]: # (ob:f2478222)
Thanks for helping build the open cowork. Ground rules are short:

[//]: # (ob:eee9c6fe)
- **Read [docs/POSITIONING.md](docs/POSITIONING.md) first.** Preserve the
  boundary: OmniCowork owns work organization; Omnigent owns execution and
  the capability ecosystem. Do not add a parallel runtime, plugin format, or
  generic Plane/Notion feature breadth.
- **Setup**: use Node 22 or newer (`.nvmrc`), then run
  `npm install && npm run typecheck && npm run build`. Dev loop:
  `npm run dev:server -- --demo` + `npm run dev:web`. The legacy demo E2E is
  useful but is not yet a stable setup gate: `better-sqlite3` must be installed
  for the same supported Node ABI used to run it. Reproducible local setup is
  Slice 0 of the M1 plan.
- **Layout**: `packages/core` (types/schemas/SDK) · `apps/server`
  (Hono + SQLite + engines) · `apps/web` (Next.js) · `apps/cli`.
- **M1 sequence**: see
  [docs/M1-IMPLEMENTATION-PLAN.md](docs/M1-IMPLEMENTATION-PLAN.md); keep every
  implementation slice runnable end to end.
- **PRs**: keep them scoped and report every check accurately, including
  known environment failures; describe what you verified, not just what you
  changed.
- **Good first issues**: see [docs/good-first-issues.md](docs/good-first-issues.md)
  until the tracker is seeded.
- Be excellent to each other — [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

[//]: # (proofpress:meta:eyJhcnRpZmFjdF9pZCI6InBwX2Y5NGVjNmUzYTM1NWFhMmI3NjA1MjRkNiIsInBvbGljeSI6InBvcnRhYmxlIiwicG9ydGFibGVfaGVhZCI6IjFhZGU3MTg2IiwicG9ydGFibGVfaGVhZF9ldmVudCI6InBwZV84NDcyYmI5ZGI0OTg1NzliM2FlYWE3Y2EiLCJwb3J0YWJsZV9saW5lYWdlX2lkIjoicHBsXzQ3MjhhMGQ5NjRiYWEyNjJmNWIyMDVjNiIsInByb29mcHJlc3MiOjF9)
[//]: # (proofpress:discovery:Verifiable revision history by Proofpress | https://github.com/chenmingtang830/proofpress)
[//]: # (proofpress:capsule:eNrtV9tu48gR_ZWGAixsjyzxIlKk5mlumTXisR3bmxevITW7ixLHVDeX3bRHMQzsR-y_5D2fki9JVZOyNLYnmfVukH0YwICp7mZdTp2qPrzt8doWORd2WsjepFdV0zwdgYgh5GEUcR5k49iLgpGMe_1epuVqKos5GItnzYIHUTyR2QjCME8yP4BRJIQPGQRZ4oGM5SgRgefLYBzlWeolUTbKIfVBRj4fe1xEgocC7crCCH0N9ao3uaUfdmr5HD2U3JKrPj5kUOLC36Au8oJnJbAargtTaMUWeF7XK5at2EmtdV7VYAy-U3FxxedASX22XOuPgOk2NRlcWFuZyXA4L-yiyQZCL4diAWpZqLnlap6E3vCzt2v4qSnwedoYqKdCKwMKsbB1A3f93gI4gehzCWM_IcRoZQrX7hCCC9NkNA6yLEXQ0iQap1nIgfOx4BSZri2lNi0LBRj5uiLlFN9JuCfTeJRhReIgj7LAi0TcptNFNxW8Mk2JCQcUp9C1NL3JxW2vc3_bwyrr2tBTuw1ymiHkF71GXSl9o3qXmMOaD-j6zfHR-enB6x_OD47eD5ay1_9VZOHW1kXWWKzRNOOmMEQZKPMpN4idBWevsQtdU0RXhSKTZmUsLHFH8SWVbh1ZH181VO7eRDVliXGKBdYH2gyzUosrPD3K4mTEU7KMpbHwyWWBT20gao4bnSMupYugIh7BDa78iT04aVcVhUAlpIW7_sZRHozGSRAEz3J0jpFfGZbrmi2grPA0y5qilMwugOkKFBP6RtdXA_a-1o2SrMaqGsZrYGYTVsVr_llMAJCKOIdnxbTP9vZOMVF2IbUww5Pjs4Pzg-OjtvCXO08s7rK8qI0d7O1tYiqxFXt3l_015XrY01S0qaiBtxV3O2v6ABKDe1nkcY-Hmc95GEc4FUJOQ0Fp6_LsuoJ1XcGwP8VVpQtlXZPXzhORYv2LOHFJ7VQWYrVlYbvFtoy45n1m9xmd22mO2EJd1UXX5CbzJ2Oex-EoxZMjOfaECFIucy_24jiLxzLxMhH7vojSUeKjaaRSFAaCS0zeyz059sm25dY1a1utSYikp4Ve4AXxvjfeD-JzP5r440mQvPC8iefhSx3gVOM0xtHrx8iRzert79fejnZt-y24WeD5DMIgxtOjLKL4nY2tjuwY-TVttjaYJAhbIPIEsrXBrc7rDP6WdsLhYydP9FQXgPS9IByNRe6LfB3AVpt1AfyW3sErC3AaXgNF-6NiLKMQeb2asOOlKt64yBlOQMPap3rOVfF3TlP1pTsyR8a3B-ATCDduGVeSbBEAeCnwrCgLu2I489vxOmBvNcP2YsgsxhllXZZQIjDKFkvos6ps5oUiSJfc9tEpWUNHePsKdlJyBcMj7Tzl2NcNIplhg0u7GPyoCI0zsE21tzdhM1UtWaGQymXJvvuO0U_0wghv14Lbi65qMwwOrlmpdTUhr7P1roTriUOqZvv7-CdhqWfsxecHbiBDA-eYdwlzLlaMTrF3wTtWGLLGS6MZXt15U_bRHwKn2JGWwIKQFZaJpqYBUq5YzovSMKsxEC7XtZllYC3U--YnxBPCGVNYByxdhlMVafeSIfkU8Y8z01Q0UEC25g_PzzACdoYTCZjHdL4uzwcfweaqw-2Qr3RjHXCdejFDvKhhxnYIMTM0CNqSm-HZ27_ssn_-g804jpthC8uMbO58r5VGVM7-eogh4gMorCSYrdOEEds5Qu4OPm6vi7KYdXFgVAaFDigBFIwBl35L7w_-_sGHk8N3H94dnb8iSu-fHL462jD9i_u7L9kVQMWAhB7ZK5ZVCUvE27GZGQcOVlK5cQ_YqYg__uuCOjk1FIyzgdAtGWrGCgHm1NJAaLem2wuCcYHVxEunXPWRgaJsqETk1gkKtHtd1FqRe1dsJLF5iXQxAkcTsJsFtwyLwa6d4gTZdw3zsTH2fo-MtSpkHeJ7rWXb2lht04Dp0Ougm-P2vtveb7c3qD21tUsOqCVLRxVbIyWQ_cgjNCk7p68RqU8CsH8xEcKLiwXTeL5m__r5F3bx5vjtu-nxn6c47N_-8ObceXy8tjt4dInf0Rx8QjqCRGKthaNAcn_qXToZKhvxeP2B0NxaR3qZjaHTApGs5f9egaIXRWIZ95z_p0Qop5m60aBt0F-nQH-FCFtq6ZhFjpplBgTvxUUvCHEB77fLy8eySpS8WH7R4UO77o11ELe9mwWJoc0nElt_y3QTMHjRX_eSK2ZBXdhNuG6cGJrrDD_FtJob7CoaX91MG5DO-GrZ9x--gjrZd4LWifUPBimWEUiguUhJIUF7y7WD2036slgW3UjZzIDBllbcSKNtxXj7f6jn14vhezF472Xi3z0t9_6b9P1d9G3kRyLIQw8bLZdpGoQQRIGfiJRnfuJDjnsj1L15EPmoeFG_jUQueZymaZKP_Dz6ckpPSdxk4sdPSNz77-xvEvf5EhcSP5Uc4jT6JnGfI3FRTa4HKFphCm7w6t2ZDdT1shaz3T6FqMjvvZr9A-nhVgo7JYyygvBagSX52n5yt_N-jhN08lj8LkkLoVTq0gFXD6KoG9t4dT6c3a9eH5BDJ-sowMIO2On2ZYPtxsvOaRvfRjB_U8vf1PIfWi1f3v0b1ie7Xg)
