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
> **Status:** the repository currently contains the earlier
> Project/Task/Session demo and an experimental Omnigent adapter. The
> Workspace-first model below is the approved M1 direction, not yet the
> behavior of the current prototype. See the
> [implementation plan](docs/M1-IMPLEMENTATION-PLAN.md).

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
## Current prototype quickstart (demo mode — no keys, no agents)

[//]: # (ob:161f3cd8)
```bash
git clone <this repo> omnicowork && cd omnicowork
npm install && npm run build
node apps/server/dist/index.js --demo &     # API :4400
npx --prefix apps/web next start apps/web   # web :3000
```

[//]: # (ob:fa37bb2f)
Open http://localhost:3000, hit **Send** on the prefilled brief, watch
the loop; then try agent → **orchestrator (fan-out)**. Real agents run
through omnigent (`--engine=omnigent`, experimental while M1 calibration
lands — see [docs/install.md](docs/install.md)). Cloud: [deploy/](deploy/README.md).

[//]: # (ob:849a1f29)
The current demo CLI still exposes the legacy commands `ocw new "…" -p
project`, `ocw ls artifacts`, and `ocw save <session>`. M1 replaces these with
Workspace, Work Item, attempt, decision, and outcome commands.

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

[//]: # (proofpress:meta:eyJhcnRpZmFjdF9pZCI6InBwX2ViMGEwOGIxMGI0OWIwMjAwOTFkYTQ5NCIsInBvbGljeSI6InBvcnRhYmxlIiwicG9ydGFibGVfaGVhZCI6IjQ0ODNlOTRlIiwicG9ydGFibGVfaGVhZF9ldmVudCI6InBwZV8wMTZlYzEwYjFjNWQzODg5OTk1MTgyZjUiLCJwb3J0YWJsZV9saW5lYWdlX2lkIjoicHBsXzhiNTg3NWY5YmVkZDM2YWYyN2E0M2Y1NiIsInByb29mcHJlc3MiOjF9)
[//]: # (proofpress:discovery:Verifiable revision history by Proofpress | https://github.com/chenmingtang830/proofpress)
[//]: # (proofpress:capsule:eNrtW91u3MhyfpXGHGBhyzMaksPf8ckCitbZFeIfHUsne2EZUrO7qeGKQ84hOZZ1bAOLXOQBgkWucp1HSO7zKH6SfNXNP_14LEsGdgN4Aa853c3q6qrqqq-q6HcjXtZpwkV9nMrRfLRaHavY4lYY21bsRrHlWFZkS-5G7mg8igt5cSzTU1XVWFstuOP5cztIYj9RTpgEfpyIKBRchb4j3TjwIi-wQxWIKJZBiOE4kNKPuctnnpShko7jxKAr00oUb1R5MZq_ox_1cc1PsUPGa9pqjIdYZRj4F1WmScrjTLFSvUmrtMjZAuuL8oLFF2y_LIpkVaqqwjsrLs74qaJDXRoui18UjrsuieCirlfVfDo9TevFOt4WxXIqFipfpvlpzfPTcGZNL71dqr-tUzwfrytVHosir1QOWdTlWn0YjxaKkxBdN5ypyFUjM3Ks3uhFEK46tmxfCcjWFp6chWEURZ4dOolHnBVlTUc7ztJcgfNWI9lxGHth4CVRrKSc-TxxAu7OEs83x2m4OxZ8Va0zHNghPkVRymo0f_Vu1Gz_bgQtF2VFT2ZayeMYIn81EoVUb0evcYLWGrDxyyc7Pzx7sr2Uo_EXGQmv6zKN1zV0cxzzKq1IzLzMiUXMQaFKk1zXi6IkZs7SnKhWF5hZYibnS9KaYWo8qvAiaI3m-TrLwKJYQDHKHC3OCnGGtc5MRr7wAyyHTmr1lg7wYpmnu8V5UZ5huNmES6l3X5H5qHOM_IldWldfrGhz0htsYPRh3G8SJjbnwvbusMnW1ouVyidVsS6FYo0JMp5LRm-yojzlefp3TjJjSVFi5oLBAvKaffz1N9azteIlv8STtC0rnAn3Djz1q1hasRgWQVbP6oViP2Owwv1RHYuTJc_B0JJYyvjFBo6sJHJcd-bcgaPv2dbWQc3rdTXf2tKMlGpVVKm-3mJdltg9wxPI8jSv9ArFyyxV5VG-gaXITXBxRHQHlk5OTo7yXhwff_v143_8t5YP24O1tgMgm6Sn61LJRm214t0k7XTas0d2fYm9WejGLvznJfZ-XlzgfFAMaSAv6o-__tdGK_4Tu_mNDfbMnUi6SezeZ9_37P3g_uDHfsZzxabsKfmwEgM7Wh4CW67Smr0_yt9PJhPzp2dP-71LzCnX4ZYX-peY2zU2QBeoLuhVBm8szqoa_ok9kGpZsCWkyz4jqduSobuXF-xMXVRjeqBoslGitm8nMyHDr840zBCudHGUI04xkRUQ8Z-1luiCfM8KaEAYDXz3HRNyMHCU56sNtpfwWRDHTvLVOSZ_xyi6IrhiL54tiqqezyzLGiNi13TTVS5xzeHx6B7jzSTNMlyguNxwlUM34nbiRF-d30Pw0LgYpt_YfbrHqhosMfUWTkgZd5OpUy7IBS3hEGXFTgpxvsk_xzPuc5jFJX53SgERIALAYXzGVK8s3WR7jkhsacd32ukQdA9Ema5qSCovyKrm7KRBUNUUYEGdsAe0e8Uesb8XEv8X8LsQ1sGm00sVOHAxd-Lph0JUc_YKjr7mWfb6gcTvafMLqOQh-9__Ya9AVqhVXTXT7c_tDUzZMnQsW1w2-aepUMByn9FGv2qTW40cL-Q8_lL6OxD3Qk2cbesa96_HLYgbASUTGjoWpeIGSOmZFpipY-n5wcwPHXsWA1fOLMDGILRi8klw55pmgzNZgzMZtoV3LtK81rC51DsR2mp_Edh6TQA1S8XFgMIQtA6IaDh8RzxbFUl9nECmqlyVaQObq9ieR0nCQzexY9eLYxH5nsOFq3xXYtS3giiwPd9P7JmwEscOvXjm-tyLpCMhCCBt4hWmU2v4a4Q_t33ASRoZOZbjT6xg4viHtje3PEw9sqy5ZeGtRuIEbQKI0565UHc_-u5rYGZtOwbSLuDnsT6IA1uoOBRRQs5O0xig3MasPg9eG3LcjizhiEhElteSG-DZhtz9YGqlsmRCbh5OvMiPco17MLm9tXXDdWwY80M_cOxIuTyRLWMDUHsNrH05VlWl5uZVy87rBzckfUUzOeFp9_xw3p5YMbku9ZX5WYdUgn6ABLyq1JJGOUP-usKxd_YM8kvKYom4gcyU2GyyH4VXnu3uj1l1hrBSjY_yVbY-hUcba9b17UppUbnOmbl4SEbTrMOUpVLN2jOlVnT6tAQCQNJXV0c5nE0OdYGLutCS0eKqF7xmlLXqvIvGl9uf1kYiAz8RQSJ85bfaGAD6Rhv3wunfU5ZOdjU95NXZ9MBkdybm0tF4TgEXeT7pj2esVRvjkq9qVW4zhGoi0yl-kqRlVesQn8E2suKcjIQ25SvY8Bsc-5nNJNJ2QZZLUK5mF6qmJUQoVgv-JoU5F4l-S1yFE9vsQKl29at0ucq0cZl7sALgbaLPM3uy92z_6ZNnT54f7hzuvXg-2X-685xi1QaRwxlIK0AKEPmzVuSDhKUR-VfLQ2iQ7IuMqZtY17gDOB0b_vfxt39lV_-7aaybufb-b6DPYoCIrDidxgUvZTeKe4AkwVyEaXMNuklYKi7tFFZVw6CmDK_DviGCG4Bsa7ghHGPs8yASnbsc5FWtu_yCLKlVjxN5AY94COIt4UHi1BC-VxrU_MEQrka65Dizqc_gta0t4_RIx49IcdPCKAsK5GmG6_deg9G01u5uqs0xJ6dD4zlFKWOmU4ZQlL5RWvl6L81RpfcgP95ZR-OtHl92QXit0rtx8xrmyP-lpzmc0hRSALzBPkRv2YWFiqU5o2Sl23SXr3icZmkNR6e3BvOErntnOfSQrHOQrXPULAAWqNNSn6ua8nVdLM0Z39M-NRzHpFopkSapQEyq1yuz9U-F2YB2HYaqKbtAvKOsai01eeNXpVplxYWWKo6UvsVKTeal2UKTKSjJ6QQHnZkalqZCIilzODA4lnidZvUkJQ7X1Rr49aI7A5G9KQ9uzE-6FndCoRKfdw55kBr3dn2PnBZ6erjxDtgu92PF7ThKwpaJQarbu6h75KhL1kB7mqWfZDIkN4lZYhy-vJpWqoRJT6lEjFRAqrfbv1RsMtHH-057HaRM-3ts7rqWRWTfYlanlm8NgXMVsxz8MiOYboxepL91hvoZXxN5fDbzgDt50mGpQR7dQpZ7JMCpSsbsnNcC0tRZZ1GsHtMq8tsd5Pq3fycTRDaF0A5Lgp09SHg-gYN4uLW1zV4qGF9zDSFMolQW69MFa_ENe3AymSioK1f_0I6djC9H33NcfkXhEwdIY3PnjvJM574G8yn26kpmdj1Ve7jNdul6IZ0z12qKNeahQ8ybYiSPhQeML2aJcDr02lcCGonfJ4XP1Tk7GiEYHI3YZAVkZjAKxKGnM3J4Bs5XJwaC6fGKw6P-ualQf38CoAA3pZhNNp8hUFdaf3Bv54CaV6BqH7xbVjZIwEn8SLizWRjGSSuBQW2h9wOfLxg0FL0wnAHaSe4nXWAb1BBamd6jMPDDP1OOjss0uLpY_BPoYNXBX56CTzz8fPD4GsjTyf1Jezvx0nOwg7s-JIhtIPDuzWqNzJKiygBtU4_hEuaeXgsoQOF0MTFSQQVx8Zbeq0CDQgWpqY8D28MQjxSy6hWKdy5lBhrsNING4_sQWQPtqW-lY-CF3qAJ6Ju0L1wR-6EdKhnFnfb72kqjq3sVTMw80qQaTgJBqFoUBYXLZt2V0Y7cP-38pVmR8L_1RA72n-w24_TYLd9_cbBHwHjv-Y_N9GBEr3pA2JUKBo2uX718AQexs98sb351BOGZ7oLHDWlKUEyris65--L54cu9f_zrYcPKhiwpdKTnBp7tBl3OOqgq9ZdxY72oIWYldux5wgpkZHcAsy8htUWzDcWhD0TthiafkrhgV1p8umEo1-L6-M0tQdPx1LljM_EyFbgd8vfuFurAdrdm4a37eABMAJF6_3v3325B69Ztquu0rtX1v7y3c53o9abMV6q-30IWX1DNvgW1IElcJw6tO9WhdwR5SHilxpba8oq5SPVEexFYO4PPWS813BK8JJgGF3NDJVdkPF1-0iKvHuoTxrZp2cCONi0bmMimZQOdb1o2UNimZQNNXBK4Fkyrmnej8wWVmU3O3GDaS4U_3kZ5iLpJKC8eI1QnCByXojTCFsXwpnqnx6gKDAQmygKvJ0iioX9E5sUaGAwkhP6qhAbaHYzaDerDRcP-07zIJ-axC99jg_GWqjyFrXSwpCl24c4Z9NlkqCAm4NC2qZR869L-hm9HmtL-S5WUfKmG9snowxoy5RuFoRFOY7f6rf4TGgBlearK7UFPoK-ADzsD77552W9e9o_mZW_fFbvWFRr3h537H25uAH2uG_ZVWl6zyJcWF8KVMnRdpHtBYqlg5oRCWmHIgRiFJRM1i5AY0qd0PLR5EMa-E3I_jmfiNoe7of1lhze3v7rP2v7_tb8Asf1QxF4iYntT--sH4xvHrBj0wbSjHPSUmtBhqjDqrRIavZp6CMWAvvPVOv1VW9Y1zn9jQyxIAosr4buJ9ndf3hAzrbqVomINhu7VAdtmO4M6RbVGIHljyihHuT4_cmWDuMdtKDVxshMLMwWmOaOiIALsOceD7h2aiHuUtyHXJMdtkarCBS6pgIUcYIkElcqow8wee5SK2kuM5Nhn0Ue57r01wdm44C5Wk2i-db_-SN2vWYQ7bQnPjyz_3t2vJ53R7RiraSdIDqnENbhz52swdH32pt7Xf1Ija4A3r9LQjS6DOU_NfDNGIINNKcxV-OuvL59WN_fVNNhN9Wn7wV1Kg_HabsbXmkwBvZXXeju_VzPN9S1PJiL0vMD5gmba7oLXP-4fGoW_708zbXxw11W71na7oc22odXWG9Sj3u886nMCPLduRrd4miKxKfMRcCF3KBZKrqmMX-OCY1HjH6804D7VtNM9MniONF9TfVD3qlqv21lxC5FI6uR1qdvbsGv4ouBc1Tp5Iucwwa0DMWJw2n7U0SC0y6sbXqkz12YJaVWtVWPDmrv-khFzcDqK7FfjtesfPGh2qBOys2eEVBdFRuR156xZNm1zoq6BtqnHp3tw-psHzYDx_mAjpX8_0GqzCdH6LunvJfLiXKcz-kqaril9GEFzMCFlGnEJREnMAWjmlS56E2t95Z_Y0uKgpmWmDD_fmnffmnffmncbQryyVCK9mVQqVn_s5t2zvm_H-rbdAHmMe8wxbl3umPUAdtDO-X2aelHgOiFyQpnE4ndv6nXxqsGu1X26em0dbTzMAtp4Nez0HeWfbPWxu3T6kOhQq2_4ASBrv_9rgu54AOQ-0fTrjFKHV9rNBK4Xn2_-Ja5tzXzlSOVarU4HpZa2znKf-klf9LsxNfz0v4h72Bl_Uy2cH-U_pnUThisdUdt_oPd4WFtsFxCLGlxQOscrfYl0A2vMTJ0c-jR117yiRhSAAhxbqX4xXzqueL2odDr5jJdnsjjPtWyJYirYT4fPnsLPUcLTpPIUDb71Wb_1We_YZ3394f8Agc7oog)
