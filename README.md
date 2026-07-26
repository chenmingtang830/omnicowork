[//]: # (ob:23d96c67)
# OmniCowork

[//]: # (ob:8f1aac15)
**Durable, open-source work management across agent executions — with
Omnigent as the primary runtime.**

[//]: # (ob:d10083c4)
OmniCowork is becoming the work operating layer on
[Omnigent](https://github.com/omnigent-ai/omnigent). A Work Item survives the
agent, session, failure, and execution engine: it can wait for a human
decision, run through several attempts or harnesses, and retain typed outcomes
from coding and non-coding work.

[//]: # (ob:0f924432)
> **Status:** the first usable local work-management loop now runs end to end.
> The default UI is one natural-language input, Workspace choice, Board/List,
> an approval inbox, and result pages. OmniCowork automatically creates durable
> Work Items and Attempts, provisions hidden Omnigent Project state, executes
> through an online host, reconciles runs after restart, projects child runs and
> human elicitations, and captures the final response as a typed Outcome.
> Teams, Packs, capabilities, hosts, and provider details remain available as
> advanced controls. Provider event streaming currently uses polling-backed
> reconciliation. See the [implementation plan](docs/M1-IMPLEMENTATION-PLAN.md).

[//]: # (ob:94feddc9)
```
Workspace ─▶ Work Item ─▶ Execution Attempt ─▶ provider run tree ─▶ Outcome
             │                │        │               │
             ├─ work state    │        └─ human gate   └─ code / docs / URLs
             └─ definition    └─ Codex / Claude / other Omnigent harness
```

[//]: # (ob:384b4e28)
## Why this and not…

[//]: # (ob:a29d4fb4)
| | OmniCowork | ChatGPT Work | Omnigent / agent cockpit | Plane / Linear |
|---|---|---|---|---|
| Primary record | **Work Item + attempts + decisions + outcomes** | project, Work chat, scheduled task | session / active run | commitment / planning |
| Continuity | **survives provider changes and failed attempts** | persistent first-party chat/project context | persistent sessions | durable issue state |
| Execution | **delegates to existing harnesses** | OpenAI Work tools | open harness/runtime ecosystem | integrations/automation |
| Result | **typed delivery record across code and knowledge work** | chat and generated files | transcript/run artifacts | issue completion |

[//]: # (ob:e42a0586)
## Local quickstart

[//]: # (ob:161f3cd8)
```bash
git clone <this repo> omnicowork && cd omnicowork
npm install
npm run build
npm run start:local
```

[//]: # (ob:fa37bb2f)
Requires Node 22+ and the `omnigent` CLI. Open http://localhost:3000, choose a
Workspace, describe coding or non-coding work, and submit. The launcher reuses
or starts the local Omnigent server and host; the first real execution creates
the underlying Omnigent Project automatically. Use **Needs your input** for
approvals and questions, and open the Work Item for progress and rendered
results. Teams, MCP/skill/plugin references, local folder, and runtime details
are under advanced settings.

[//]: # (ob:5c77f885)
For a UI-only sample with no real agents, start the server with
`node apps/server/dist/index.js --demo` and the web app with
`npm run start -w apps/web`. The real adapter is calibrated to Omnigent `main`
commit `61fd72350ea4c4aba776fbc01c40774079d352e8`. See
[docs/install.md](docs/install.md).
Cloud: [deploy/](deploy/README.md).

[//]: # (ob:849a1f29)
The CLI exposes `ocw workspace create|bind|archive`, `ocw work
new|run|done|show`, `ocw gate resolve`, and `ocw outcome attach`. The earlier
session/artifact commands remain available as a compatibility layer while
existing local data migrates.

[//]: # (ob:b3a6a161)
## Architecture

[//]: # (ob:12cf1d1b)
TypeScript monorepo: `packages/core` (types + zod + client SDK) ·
`apps/server` (Hono + SQLite + WS; provider adapters) · `apps/web` (Next.js) ·
`apps/cli`. Omnigent supplies Projects, harnesses, sessions, auth, MCP,
skills/plugins, policies, hosts, sandboxes, sharing and deployment. OmniCowork
adds durable Work Items, attempts, human gates, Workspace Packs, run
projections and typed Outcomes.

[//]: # (ob:7ff42b80)
Accepted changes to the product-contract documents carry a
[Proofpress](https://github.com/chenmingtang830/proofpress) decision ledger:
Git records file history; Proofpress records the stated reason, actors, claims,
and consequential rejected paths for Markdown and static HTML—not source code.

[//]: # (ob:bde724fb)
Docs: [install](docs/install.md) · [concepts](docs/concepts.md) ·
[troubleshooting](docs/troubleshooting.md) · [FAQ](docs/faq.md) ·
[SPEC](docs/SPEC.md) · [POSITIONING](docs/POSITIONING.md) (red lines) ·
[ROADMAP](docs/ROADMAP.md) · [M1 implementation plan](docs/M1-IMPLEMENTATION-PLAN.md) ·
[contributing](CONTRIBUTING.md)

[//]: # (ob:1d8201cf)
## License

[//]: # (ob:a9258aab)
Apache-2.0.

[//]: # (proofpress:meta:eyJhcnRpZmFjdF9pZCI6InBwX2ViMGEwOGIxMGI0OWIwMjAwOTFkYTQ5NCIsInBvbGljeSI6InBvcnRhYmxlIiwicG9ydGFibGVfaGVhZCI6IjM1NGEwOTU5IiwicG9ydGFibGVfaGVhZF9ldmVudCI6InBwZV80YjNjZjgwNzQzZGYzNmFiMmU4NGZiMmYiLCJwb3J0YWJsZV9saW5lYWdlX2lkIjoicHBsXzhiNTg3NWY5YmVkZDM2YWYyN2E0M2Y1NiIsInByb29mcHJlc3MiOjF9)
[//]: # (proofpress:discovery:Verifiable revision history by Proofpress | https://github.com/chenmingtang830/proofpress)
[//]: # (proofpress:capsule:eNrtXVlv3EiS_isJDTBwq-vgfcizDWjcnm5hfGhs9faDZUjJZFLFNousIVmSNbaBwT7sD1g09mmf9yfsvu9P6V-yEZHJo1Sl0uXpY8ABelzikRkZGRnxRXxJ8sMOL-s04aI-SeOdvZ3F4kRGBjeCyDQiJ4wMyzBCM-ZO6OyMdqIivjyJ0zNZ1XBtNeOW6-0FjutaViAMw3DhTsHD0E6kHRqWhNtiw7aDxLJcGYXCSFzPMP04tBzfc5zYk55jQbtxWoniXJaXO3sf8I_6pOZn0EPGa-xqBD8imcGBf5VlmqQ8yiQr5XlapUXOZnB9UV6y6JIdlkWRLEpZVXDPgot3_EzioFYOl8UPEoa7LLHBWV0vqr3p9CytZ8toIor5VMxkPk_zs5rnZ4FtTFfuLuVflyn8PllWsjwRRV7JHHRRl0v5abQzkxyVaLsON0I33FFHTuQ5XQTKlSdOZIskMHzHjhPb45ElAyeJrAQlK8oah3aSpbkEyZsZyU6CyA18NwkjGcdwU2L53LFBl2o4WroTwRfVMoMBWyinKMq42tl782FHd_9hB2a5KCv8pU7L-CQClb_ZEUUs3--8hRE01gAdv3q6__Xzp5N5vDO6k5Hwui7TaFnD3JxEvEorVDMvcxQRzsGESmpyWc-KEoV5l-bYanUJZ-ZwJudznDUl1GinghuhrZ29fJllIKKYwcRINbQoK8Q7uNay49ATng-Xw5zU8j0O4OU8T58UF0X5Dg7rTngcU-8LNB95AUd-x1auqy8X2DnOG9jAzqdR10mQmJwL071HJ7u7LxcyH1fFshSSaRNkPI8Z3smK8ozn6d846owlRQlnLhlYQF6zn_7-I-vEWvCSr8gUm4YR2MK5h0zdVSytWAQWgVbP6plk38PBCtaPbEUcz3kOAs1RpIxfbpHISGB1O7Z1D4m-Yru7r2teL6u93V0SpJSLokppeYtlWULvGfyCZnmaV3SF5GWWyvI43yJS6CSwcER4D5FOT0-P804dP_3495_-839IP-wArLU5AM0m6dmylLGetlry9iT2dNaJh3a9Ip4dOJEjrWBFvO9nlzA-mBicgbyof_r7f2-14t-xzXdssWduhTH4Huch_X5kH3vrB_44zHgu2ZQ9Qx9WwoF90oeALhdpzT4e5x_H47H6rxOP_N6KcNKxuOEG3opwT5QN4AKqC7yVgTcW76oa_BN7FMt5weagXXaDpm7bDK69vGDv5GU1wh8YTbZq1PTMxBZx8NmFBjMEVzo7ziFOMZEVoOI_0CzhAvmKFTADQs3A73_PRNw7cJzniy22l3Dbj1T4-bwSo79jGF0huEJfPJsVVb1nA0gYQcSucaXLPIZlDh4P1zHcmaRZBgsoKrcs5cAJuZlY4WeX9whk0C6G0R1Pnh2wqgaRmHwPTkgqd5PJMy7QBc3BIcYVOy3ExTb_HNnc42AWK_LulwJUABEAHMYNpnrl0m22Z4nEjM3oXj0dQbuvRZkuatBUXqBV7bFTjaCqKYAFecoeYe8V-5L9rYjh_wX4XVDW622jj6VvgYu5l0xfF6LaY2_A0dc8y94-iuHvqf4LUMkX7P_-l72BZoVc1JU-3fw52SKUGQeWYYpVk3-WCglY7obZ6K7a5lZDyw04j-7a_j6oeybH1sRYk_7tqAFxO4CSEQ2diFJyBaToTAPM5Enser7tBZZpR4GV2AbARj8wIvRJ4M6pTY0zmcaZDLoF71ykeU2wuaSeEG01fyHYeosANUvFZa-FPmjtNUJw-J54tiqS-iQBncpyUaYaNleRuRcmCQeobEaOG0Ui9FyLCwfyhxiOeoYf-qbreYlpQ5JhmYEb2Y7H3TC2YlBEbAcoK5hOTfBXKX_P9ABO4pEdy7C8seGPLe_IdPcMF059aRh7hgF3aY0jtPFBnabtwHR3Rz98DsxMtqMg7Qz8PFzvR74pZBSIMEFnR230UK42q5vBq26Om6EhLBGK0HCb5np4Vjf3MJhaySwZo5sHJ17kxznhHjg52d3dsBy1YF7g-ZYZSocncSNYD9SugbW7Y1VZkjRvGnHePtqQ9BX65Jin7e8v9poRSxYvS1oy31NIRegHkIBXlZzjUc4gf13AsPcPFPJLymIOcQMyUxRTZz8Sbnn-5HDEqncQVqrRcb7Ilmfg0UYkOq2uFC8qlzlTCw-S0TRrMWUppb72nZQLHH1aAgKApK-ujnNwNjlMF0hRF6QZUlc94zXDrJXyLjw-n1w_G0nse4nwEwGZeTMbPUCvZ-NBOP0rzNLRrqZHvHo3fa2yOxVzcWg8x4ALeT7OH89YM22Mx3xRy3LCIFRjM-3Ej5O0rGoK8RnYRlZcoJFgp3wBNnwOw35ushjSdoGWi1CuZpeyxkuwoUjO-HkK5lwkdJe4Cicm7LWUzdVv0vkiI-NS62ABgFdHn-fm-OD54bOnz5--ONo_Onj5Ynz4bP8FxqotKo-wRuJDChB6dqPyXsKiVf7Z8hA8iPaFxtSeWNawBmB0rP-_n378N3b1f5uOtWfW7v8R2mcRgIisOJtGBS_j9iisA0gS1EKY6mXQngRLhUU7BauqwaCmDG4H-wYVbACyjeEG4Bgjj_uhaN1lL69q3OUdsqRmeqzQ9XnIA2i8abiXOOmGH5QG6f_gECyNdM5hzKo-A7ft7iqnh3P8JU7ctFCTBRPI0wyW30cCo2lN7m5K5pij08HjOUYpZaZTBqEoPZc0-dQXSVRRH-jHW-vQ3urxqguC2yrqjavb4Bz6v_QsB6c0BS0AvIF-sL15GxYqluYMk5W20yd8waM0S2twdNQ1CI_ounOWfQ_JWgfZOEcSAWCBPCtpXNWUL-tirsb4EfupwXGMq4UUaZIKiEn1cqG6_rZQHWCv_VA1ZZcQ7zCrWsbUvPKrsVxkxSVpFYaUvocrqZlXqgtqpsAkp1UczJmqYVErqJIyBwcGjiVaplk9TlHCZbUE_HrZjgGb3ZQHa_OLHYNbgZCJx1uH3EuNO7t-QE4L8_TF1jVgOtyLJDejMAkaIXqpbueiHpCjzpmG9ngW_0STQb3FcBYFB19eTStZgklPsUQMqUAs309-qNh4TMP7PXkdSJkOD9ie4xgGNvsezlJq-V41cCEjloO8TCmmPYY34r-Uod7ga0KX27YLuJMnLZbq5dENZHlAApzKZMQueC1Am5R1FsXiMV6FfruFXP_-H2iCkE1BaAdLAjt7lPB8DA7ii93dCXslwfj0MgRlYktlsTybsQbfsEen47GE6crlvzTHTker0fcCFr_E8AkDSCO15o7zjHJfhfkke3MlM1tP1b6YsCe4vCCdU8tqCteoHy1i3hYjeSRcwPjCToTVoteuEqA1_pAUPpcX7HgHgsHxDhsvAJkpjALqoNMZOjwF56tTBcHoeMXBo_5BV6i_OgWgAG5KMhNtPoNAXdH8gXu7AKh5Bap2wbsRZYsGrMQLhWPbQRAljQZ6tYXOD9xcMNAtukFgA7SLuZe0ga1XQ2h0-oDCwNd_xhwdFlNv6cLF30I7cNXrvzwDOeHH968fr4E8Su5Pm9UJN70AcWCt9xuEbkDh7Z3VEjJLjCo9tI0cwwrmnq4FFEDhuDDhSAVTEBXv8b4K2sBQgdPUxYFJP8RDCll1Ewr3rGQGBHb0QTXjh6AyDe2Rt6IYeEkd6IC-bfaFIyIvMAMZh1E7-11tRc_Vgwom6jykSTU4CQhC1awoMFzq664cbZv70_5f9BUJ_2vXyOvDp0_0cfzZXn748vUBAuODF9_o070jdNUjxK5YMNBz_ebVS3AQ-4f6cv1X2yB4pvvgcdU0JiiKqsJxPnn54ujVwR-_O9KibMmSAit2Hd81Hb_NWXtVpW4xbq0X6caMxIxcVxh-HJotwOxKSE3RbEtx6BO2toHkkzEssCsUHxGG8VKsH99MCSrGk3JHfeJVKmB1xL80W0iB7X5k4a15PABMACKp_wfzb7do69Y01Xpba3X9u3M7642ukzKfqfp-C13coZp9i9b8JHGsKDDuVYfeF-ghwStpW2rKK2oh1WPyImDtDHzOck5wS_ASYRq4mA2VXJHxdH6tRV4d1DXGtu2ynh1tu6xnItsu6835tst6E7btst5MrCicFNNMzYedixmWmVXOrDHtSuGPN1EeVK0TysvHEKoTCBwrURrCFsZwXb2jY1gFBgQmygJuTyCJhvmHyDxbAgaDJgTtKsEDTQ9q2hXqg4UG_U_zIh-rn234HimMN5flGdhKC0t0sQvWnEKfOkOFxgQ4tAmWkm9d2jdMTwpwoqZwY0CCYRi6ZmBREqJL-69kUvK57Nsnw401aMoblUEIR9st3dVtoQGgHJ_JctLjBLoKeJ8Z-DB42cHL_tq87O1ZsTVWaNQNds_7tJkAuokN-yyUlx16scGFcOI4cBxI9_zEkL5tBSI2goADYhRGjFvtIDGMLcvigcn9IPKsgHtRZIvbDG4D_WUGm-kvxwlsGTryN0h_AcT2AhG5iYjMbfTX18o3jljR48HIUfY4JR06VBVGvpeC0Kuqh2AM6JivxukvmrKucv5bCTE_8Q0uheck5O_uTogpqm4hsVgDhx7EgE3Yfq9OUS0hkJyrMspxTuOHXFkh7lETSlWcbNXCVIFpj2FREALsBYcfxB2qiHucNyFXJcdNkaqCBVxiAQtygDkkqFhG7Wf20EcpkV5iqMcuiz7OiXvTwVm54DZWo2oG9uvXxH7ZIaxpQ7heaHgPZr-etka3r6ymOYF6SGNYBvdmvnqH1s9u4r7-C4msHt682gYRXQpznqnz-hiCDDbFMFfBP9-9elZt5tUI7KY02u7gE0yD4bYnGV9SMwXMW7nG7fxSZJrjGW6ciMB1fesOZNqTGa-_OTxSE_6xG81U--CWVVuj3TbQbFuots6gvuz8zpddTgC_GzdDFI8uEqsyHwIXdIdiJuMllvFrWOBwkfaPVwi460g74sjAc6T5EuuDxFU1Xre14gYiodbR6yLbq8VVcmFwrmpKntA5jGHVQWMo4LTZ1KER2urVWlZk5posIa2qpdQ2TNJ1iwyFA6cj0X4Jr61veCBxkAnZP1BKqosiw-aJOdOXTZucqCXQtnF8xMHRngcSQHl_ECPF5wea2dQhmtYS7ZfIiwtKZ2hJKtYUN0bgOTAhqYi4BFSJwgHQzCsqeqNoXeUfxSJ1IGmZSSXPQN4N5N1A3m0J8dKQSezasZSR_HWTd8873o51tF0PeYw6zDFqXO6IdQC2R-f8MqRe6DtWADlhnETiFyf12nilsWv1EFavqaON-llAE6_6TN9xfi3Vx-7D9EGig1RffwMga_b_6aA76gG5a0i_1igpvGJvKnC9vJn8SxzTsD1pxdIxmjntlVqaOstD6idd0W9janj9E3FftMavq4V7x_k3aa3DcEURtXlA73G_tthcgCISuMB0jle0iIjAGjFVJ4f5VHXXvEIiCoACOLZS_qB2Oi54PasonXzOy3dxcZGTbrHFVLBvj54_Az-HCY9O5TEaDDzrwLN-Vp71bozqb5Y2vfWDfbcoFW98uusZAq115KtAzgr23dbXpkcyNj7l9MDu8uU8kmgAb97sEDCEY_jvZOft2zs-v_R5Br6NYOzN3YaRNNwRQR9yyUVUFZDgyC4jGRd5dkmOdVkppguva30COBMAAuB0eTauaA9UhGQTJtiqVDfnKWW44EhUFe4ac9giXt4wWz1NQZQD6J1hRqvZtVw92kIqhc5ImMl11nBtb19LTAAjufqIga61NcxagsU2ik4auLawJYJ2cbT6cXHCFLdlVTsZ-rycznBlzDaj0W8ghioAqiEFAWiVAahCKRWDW_gMkVNvQppsJl-P-tOrXD4k0Y0cKnKvUImqAokSKOX3tQRAS8MRiG64LVfZEV7cm8z5EpQbqxrCMq1mgM7SBaKktkZJtV1Vcm0MCsUZt1AzLs6SoohbG7s9ucoDywutxDSEJ20Z-nEgo1j0n5tamY_W0q4aR7MMlOX1ydOWP7mZPB187W_E196eoW-ZuI5_cz5tptd-FnLR425gAMBwAityhHAjz-O-CGxu-NJJpDRMV8rQtQ0nFgnAYrjGsYTDYZG4lhD-9UNaoxS9PcPYM80NlKJnh77nee5AKQ6U4j8lpehYcSh8sIlAxHehFFUs2R5bKB7jczkq4GaXE2ToDmqW5iJbxnJz0SKdz5fq8V95lS5TpYoxEmTYUq9iMWLfUoUDUUY1_brbJLVaxbha-5geST7HptRTPmndVsm4vlOXhmj6-uzj1f1TU20T2Nj-4cEEUr5z2VWYyA0z9HIVDUjNJWDRhlrQuEBhMoQOgA2xLZq-huAc2M2B3RzYzYHdHNjN27CbpmVb0jFtzxPJVnbz9pB74DTvxWkCtosSGQo7SOR9OM0JPpaL3FKDcSAYX4E4-CDv7u7zS7Lz3d3Rcd6-GiHFwAsBXXkYimFwQf_lCIgCyBifPzmcEjujyRms3UiI9_Sg3DLH1b-7239EGBsi5lSl7bg9qgl-bSmg9WsYx7ESBNrqE6unKF7HodNKliU4PRXz22Xd7DNHTmGFgD3O-yiy9c9UBNtAwj6m6s-Vd1PUuL2rh-I1rAGYDchHAqJe5mKmgMjNjCzgvAcxskLEbmyJ2E_iGxhZrCE19CtxphftiNSMfMSxfuTIT57LhnDVS0hefATFfYxh4X2sZsVFc5oQQSmrIqNbWj62YU7B23MxO6Wtbt3OOe29p42_6jhgDej4OQQL8uqQIvHVGpdOWagcdpy3U64KVTGvOZun9DT2QNcOdO1A1w507UDXDnTtQNf-I2v6n421pJSIakcqb6GFcq4JyHHn3XF-KYui-hP5Xw6rvKWMcJ_eaI0xWyWbyJzGXZ2pITnvTjC-Usyg3vCPEQ_AP7Kuy7pfmUOE0la0IDqDQ00u1U445L2U5XTxl4BQ82bsLcReSehW196wjNjpTpXOSFX415oa-7KhwjYSe2tMXkdfrnJ5V1VL5au7k3exxU3u2JFlJp704igWiWtz7qzZyTm9QLwxke7VPe2gSM-46VLNT49upejV5_Na8uLn5fN-jsV4e250AwdkfdpM8fwstJaVQB7j-X5g247DfdvzAtf2IXL4EJuiBHIcxxOmjG3DjoLAA58dCx-ABEyQJaW5ZUgbaC3H2LM30lqG65ngYQZaa6C1_ilpLT80XSexEscgIxtorc9Fa-2r0Hw16PYxCulnvWzeGBU2RS9ObNLcDupcGRe-O6Fu7RAaEirVowCiGDZsbBO3Ru8EHDfF_7oAv16cXXbU2iqvNjw4OFBrA7U2UGsDtTZQa78xai0JYsu3IOGKA2ug1n5T1BpVlmVN2fy2ysoVCo7er9Dgt7Rqn51U71VvezlFpHOqvTGoBZZIDIbiGpI7wuER930viYRhCsfwffgvjG3XksEpoSJIMQaWb2D5BpZvYPkGlm9g-QaWb2D5fiMPZd71caCNn8S7S6O3-2TdrVq8-hgRWpNlgVW82aHYrh4t2vZIkSt8PwkC95Z9r7_m8E9Uz_3uQD9OyXH5KribF5qVI2A80kkLuWKK5-zi85GmK083dtRcmi-Wta7JKtBE-QkVHbnG3R1hBxEcXNXZGD_wIuMOWEBuAEnJ3R_wfM7fyRUOoP-YZ8NZrj5aCFgOq1Q1LAw9lDb5nVxnhdf2_53OWgDd4AtTK_qKlRxrAKp7VlmCLO9O-D59D84ZAawuSYj2VbA0xOVi1GYupEpc-qDekX6NG8fPoehvPelac3yORV1KctCJV5PrTPWKNbaMKJECfQK6vijGTR1YvZIuo4-YUPkJA3pjuBLkWVLIuYlkbqaKitY40KpN93hf1Y1iaWizFMv8rX7oGy6UlILrTnO0DZ0412AzVynontk0sKNhpOf4Vp6OA26o6LtxzVu-4LzpQdFlpcpha2urXVYrVkZqWGGZGy7xV_jU6BAMfk3B4PZ7Ira-FXb1qdSOyv5Z6HvIi63AEbZncOm5QWgKE5A-N23p-FaSeLE0Qh8JfpNHYcKdwE08JzEs2_LgJkfeZnCrRL5_ZEC37p5hbyDy2y-5D0T-QOT_MxL5sJAsMAjfl_E9iHwd2zqsuPLpzYarJi5f5lQ_hX-Izj8itJZwZGO-O8AJRQ4BkAZYYzaGLPZsiV-mpajZL96IWZEikf1H_MDO9Fla1UR4I82tYRLcExXvG3UR3bPACtrq13saEEbfYlOhvi0nNa_XVRUlaqjbSdBiswpRStz__lsD36h0MtL2gNPzVQd58HN46Cip6jWiiksuiD0iLfEEq86agh81PGHFum_woTjYoipuScJtXG9moJqMohsqPUs5FWaqBVZqVMV0pcSl5gLgOtyt62KixxG0xTm9QUC_YwONMNtYkaW5aHApVRiKDDR_uPqcrsoQ0Dq71yUvsfi8mlKonQxKQakCm8OTusN2gmE7wbCdYNhOcJftBILbEuA3gGcZ32k7wdZFBFDVhdTXtC03_IfvFFB_9PcJ6D9Jzj1CIDe9-TcQfsitxOx9aHmdytf78iv2AufMsr5sK1-nLQ2NhOmEbXtHMMAU_KgtX3l3bNxU3a7dCqACbbWMYEkqYrQti5QSIyTuDejKKA3y6og5lRxSCQWEedyDapROdhBVQx71hmLaHpBdohTrLHofKU0YFsl2d1-AIVXqs7mE0MCQAd8CPm5KVfrNXmrHoMYPtNRWdhUQKIY7zoh9UoANRcHQr0tdkwadbNnfMNJqSIoMbtbIr3nvh8IqIFqpx7mpbnY92QF4QHIzTOKwpfl6ab-2mYfk8ZQ8nd5q18tpa4q4ewWubu_urwU2vmi3umh2feVpj5u2NOCH5DEksGFLw7ClYdjSMGxpGLY0DFsahi0NP-uWhref_h9MU7TV)
