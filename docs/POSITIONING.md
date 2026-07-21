[//]: # (ob:484d505a)
# OmniCowork positioning

[//]: # (ob:f560a929)
Status: **working product boundary — 2026-07-26**. This supersedes both the
earlier chat-first framing and the assumption that multi-agent fan-out is the
product moat.

[//]: # (ob:5b97b07b)
## What it is

[//]: # (ob:464136ee)
**OmniCowork is the durable agentic work-management layer across execution
engines, with Omnigent as its primary runtime.** It keeps the intended work,
human decisions, attempts, and accepted outcomes alive when an agent delegates,
fails, stops, or is replaced.

[//]: # (ob:adc675f7)
Codex, Claude Code, and other harnesses own how one execution reasons and fans
out internally. Omnigent owns the open execution substrate: Projects,
sessions, hosts, sandboxes, capabilities, policies, and deployment. OmniCowork
owns durable work state across those executions.

[//]: # (ob:e5f38bad)
> Agent execution will commoditize. OmniCowork exists so the work survives
> the agent, the session, the failure, and the provider.

[//]: # (ob:14f9a0d9)
OmniCowork is independently released but intentionally belongs to the Omnigent
ecosystem: a flagship work-management application and integration pressure
test, not a fork, replacement runtime, or proprietary plugin platform.

[//]: # (ob:a6e8fb0d)
## Product boundary

[//]: # (ob:9d74d4ae)
| Product or layer | Canonical responsibility |
| --- | --- |
| **Codex / Claude Code / other harnesses** | Execute one task and manage their own internal fan-out. |
| **Omnigent** | Project/session lifecycle, hosts, tools, MCP transport, skills/plugins runtime, policies, multiplayer, and deployment. |
| **ChatGPT Work** | First-party Work chats, project context, approvals, files, and scheduled or monitored work. |
| **OmniCowork** | Provider-independent Work Items, planning state, attempts, human gates, run traceability, and typed Outcomes. |
| **Plane / Linear / Notion** | Optional sources or destinations of commitments and knowledge; OmniCowork does not rebuild their full PM/editor breadth. |

[//]: # (ob:0142d19f)
The user-facing center of gravity is the **Work Item**, not a chat or session.
A Work Item can outlive several attempts, switch harnesses, wait for a person,
and combine code and knowledge Outcomes. A session is evidence of execution,
not the work record itself.

[//]: # (ob:b73802f6)
## Core objects

[//]: # (ob:aedc28e8)
- **Workspace** — the OmniCowork work surface backed by an Omnigent Project
  plus local work-management extension data.
- **Work Item** — a unit of intended outcome: title, brief, priority,
  status, definition of done, team selection, and links to attempts and
  Outcomes.
- **Execution Attempt** — one immutable launch snapshot and its provider run
  reference. Retrying or changing harness creates another Attempt.
- **Human Gate / Decision** — a durable question that can put work into
  `waiting` without pretending the Work Item or run has failed.
- **Run Tree** — an observed Omnigent session tree. Harness-native fan-out is
  projected, not reimplemented by OmniCowork.
- **Outcome** — a durable link to files, documents, URLs, or a concise result
  accepted from one or more attempts.
- **Workspace Pack** — an optional portable composition of existing Omnigent
  capabilities: agent-team references, MCP/skill/plugin references, policies,
  and deployment defaults. It is a manifest, **not** a new OmniCowork plugin
  ecosystem or runtime format.

[//]: # (ob:9d482e26)
## Omnigent Project integration

[//]: # (ob:6a1b808d)
Omnigent's first-class Project entity was introduced by merged
[omnigent#2765](https://github.com/omnigent-ai/omnigent/pull/2765), followed by
session membership, UI, and config support. It is the runtime anchor for
session grouping and defaults. An OmniCowork Workspace binds one-to-one to an
Omnigent Project and must not duplicate those settings.

[//]: # (ob:f259bbaa)
An offline-created Workspace may be provisionally unbound. Once connected,
OmniCowork creates or selects the Omnigent Project and treats it as canonical
for runtime identity, name, session membership, and runtime config. Project
memory/context remains an upstream future capability and is not duplicated in
M1.

[//]: # (ob:1fc20dfa)
## Explicit non-goals

[//]: # (ob:fb590f2a)
- Building another agent runtime, harness registry, MCP protocol, skill
  format, plugin marketplace, or deployment platform.
- Reimplementing Codex or Claude Code sub-agent fan-out.
- Replacing Plane/Linear's full planning system or Notion's document editor.
- Making chat sessions the sole project-management primitive.
- Creating a separate OmniCowork-only capability ecosystem.
- Promising lossless migration of a provider's private session state. Engine
  replacement uses an explicit handoff packet instead.

[//]: # (ob:62eebab7)
## Naming

[//]: # (ob:534d1763)
**OmniCowork** remains the independently released application name. The UI says
**Workspaces**, **Work Items**, **Attempts**, and **Outcomes**; the underlying
runtime object is called **Omnigent Project**, and provider-specific trees are
called **Runs**.

[//]: # (proofpress:meta:eyJhcnRpZmFjdF9pZCI6InBwX2VkOWE5ZjlhNWNlY2E4ZmU1NDEwYTM3MiIsInBvbGljeSI6InBvcnRhYmxlIiwicG9ydGFibGVfaGVhZCI6IjM0Yjg5NjhlIiwicG9ydGFibGVfaGVhZF9ldmVudCI6InBwZV9jZTVjYjk3NmNhYjE4ZjI3OGUyMjZmOWMiLCJwb3J0YWJsZV9saW5lYWdlX2lkIjoicHBsX2UwY2FmNDI0MDkyZTg1N2ZhOWIxOWExOSIsInByb29mcHJlc3MiOjF9)
[//]: # (proofpress:discovery:Verifiable revision history by Proofpress | https://github.com/chenmingtang830/proofpress)
[//]: # (proofpress:capsule:eNrtXOuO20aWfpVC58fO9Eot3i8dYIBeTzZjIIkbHmfnR2T0FMmixG2K1LDIthXbwD7EPuE-yX6nqnhRX9RytzMTBAmCWBKLVadOnct3Tn3OhxPetEXO0_aqyE7OT7bbK5HFPM5j7qci5VEufM-2uBs6J7OTpM52V1mxErLFWLnmjh-c52EeuGHm-yKJciu1eBzFoe26gROKKEucIAyyxLbTyEuFHUaZ8B0_DIXgiR9nlh9i3qyQaX0jmt3J-Qf60l61fIUVSt7SUjN8SESJH_5LNEVe8KQUrBE3hSzqiq0xvm52LNmxy6au820jpMQ7W55e85WgTe393NT_LbDdrqEJ1227leeLxapo111yltabRboW1aaoVi2vVpFrLfbebsQ_ugKfrzopmqu0rqSooIu26cSn2clacFKi6yVRHETiRP9yJW7UIChXXKXCT5M4DFKe2FHuhJFwnCCPU5Ksblra2lVZVAKS9ydSXgkr5bnneFbsiMgPcx4ndsztWG_HSHeV8q3sSmzYITnTusnkyflPH07M8h9OcMp1I-mTfiyyqwQq_-kkrTPx_uQtdtBbAxbO6lQuLl_99eWbl69-ePnDt2eb7GT2WebC27Ypkq7FKV0lXBaSFM6bioTFMxytUFN27bpuSKzroqJZ5Q5PNnhS8Q2dnxZvdiLxIuY6Oa-6soSw6RpHJPQmk7JOrzHWi7zMt3yO4TidVrynrbzaVMWL-l3dXLNtLQsSCAeMIWZBnmVKki0ZlXiHX75iD77T7rYkFJ0s_fBpNi6e-wHM34mfufhfW9528pydntJbGMxwylmXtiypuyrjMPb_-5__ZY7lBHMrnDvW6ekZewM_YLLbilHELW_4nnw-LC-xwmRPvr-tecsK_CsPKuQrtjfwgBa8wLPdQIgnrHJ6OtEW9tOuBfsbPks4s2C8yhg9mdfNilfFz5x0yUq-Ew2DWTy8b56lQejn4RMkInlW8B9Wv6u0POK9SJVNQ9uJbBvEqHNmzFrIGTNWik8HJBJ-7kYJz54g0Z_YZckrsfiOokTDNrxCrGCIXJui3UBSecZ-qJV8-pFk11X9rhTZSpwdkMj24MRWFj9Bopc0gPWa-jfJ8pKv5LrYsqxe5XWdMY4oVqT6vOgUecUKrLFq-KFTC0SUJ9a-ji5vecIjNnvP8AOWG2ehl3lcPHnFj-w7ZY0f2Qtewc9TXiJRyS3MoUiKsmh37OOy-sjm8zkz_6Wv2uwnwUXlgT3RLNtzMjvOnyzaG5guJa05ojeFlBRHRX6TM5zCDUlm_O30lDyOvUQIPj2dsapuDxlyErqR5eTBnlwv6kawOqE8-1hQuTX0wOFwkaVOJKInrTQ321KB5PRUxU_Osq5RWGJPL5ibw7UaltcNW9W8lLNRsBJg45bJeJEjnOBOyFdB41KDjd7Yyf4f0ccjrx7QT8DtJLKi7ItIMnFm5B7kLZGxvGhkO09LLuUwHYbAdJbVH36qzRtfOeEBc8kdP04Szr-IkD9i8RI2ixjVbRGJBd-wi8uXbCMaCnsUaCQ8CX73MwXmSWq5PpQl7Tx1rCzfl_Gb9xTBEArh1nNlFY8c5L0vHMIOgMNW7jxn1Tn7j64oaWbsvYYvN4wrvTYdNLURsz5NISatYMjNbsa-f3FJJ9weMPHAESLhyX72_IFvHoNQX7Fh0IF9-66X2WHgfubsU6QAf27EBk6rA9g02RCCPKcMlgmZAozCLO4ipLezHiOfoAih5H2Vwpg0OlVPerQrruKUh7YvbBFDotC1QkfYMBZSDlSu5jQwnhkYz1BQpNfbGkatqpJGrUQQtv9GCPYt4X-IvZvMMK0JJpOoauOJ5YKs8_Yqh25Fs20KU5XIxD7njsfzyOKB7QdpYOWxa7lu6ubcy4Iws7PcikLh2SINXYdKPQfZ2cmCBFpwIj8luA9fa1V1oU_r3I6B0emXkwGpBm9s_9zyzm3n3y3r3LLwltE4FRwx4peT-DCP8dcPX7YkUVanK4Y1l2tCq1nkxXGYCze1MUDNMSkijEF-Xj1gpratMI146Pm2G_dTT0oEM_Xz0H6DyCyU3S8JDpYFnB51UTtX0ZotWK-duXYdljfKtxBjlbM0Qu0GBfR94NBsxOHQoO9HVux6_UYmtUSvo8dLBDNfmMSOJ6xEBFkw6HysGsx8zykGWFtvgW2WVZ9bzhAkgFNL0Uo8Fow0V1czNQ21GRAqWYsEMmNt11TqMeIgBU-9fNXWywoBKi9WXYNkuOnKtpjr8DpUBAdUaHkW4L6wg1AMW56UJbcz4ROqjXUtWzlbVhJbSur36iEGQvUzpkJLQT_RfjOxLesd1QpnU7Me1qRvmKdrYDdYbdA5Xh-gIT4jgNQNHEFNS1LPSYFUifQOMqPMs6yoUaPRr16_7loMEvKAurxAxMKOkIpT3qtrUjMZdT2nFJrsfFn9aRgw6jvZwST6E1cB_eKlMpEDYodWlHIuIjdSCU2JPSmsjNjPqZfUT6rfAzNcVtRE0RidK6DWFKKliLEtuxU8fAvTBozdsJrsG75e4hg3E0hwYC-Bk3t5GoWJk0SDxY4l2ej0x9VYvR_YUcDTzHdtYfWzTsouM-vz6ijsD97-kf1Fu8nC-AgSci7SXVqK3lkQJWrAewWC4FqVpJwKt7kuylIutA7liJ5GL1Lev1XBZrbnThMxBmzy8Z6oxaZRa9-tEp5el_VqkdS8yeAwkH1VqTNrazIEHXN0rIJo87aeqxmxgVTw3s96H1v08V8Own3zHuGugkbV7pWAUzdaGJfRkIrVW_qG0bLuGsQAMiVknLaolOySKki1Pm1tcK-vYcrKLBuRECaluFKgpALqYZffL0RGKYclQFlZu4Zk95W-xmK4HQkvdJB8eNpbzKQaNhbznPKWq4ypwjvhDrWvM3ZhIj8GshR6X_Mb0R88DrLF79t2LwKna-xU54RlhaMx4XZyAhf9aJIG-TgTFYwCQg5hR0tEgppGNWZSzVoIIkWZH4qZKfwojD0eBHmvqEl5Pjrs4zV3D2DiIAsD3w0ye1D9pAw3Mz6vth61TMmLMZNDTNjVKiEtEniRZ8tqvn-CZrWuAuqAHilKVkCfvf2fM9Sn5PAJImM-5KydWkoq5DWjxCeaxdSvFCooqmtJPkcn2eetbdf2QnzTH1kvRDUW7-aUF3gVfimwflGlZadKM435F8pYmDEWprRwRgiFAFkDkFIWMDeSUKiIQILAAsZIYaR4pfd5R-0kPb2TFyUFLCDnTmXEGfvx9Xe050Znt7SQBAIl7JrE0NAT-kP2G2HNqHUdxS4h0LjrIUIMlc8EAmjjLiherAb90Eop3-pghYB6PsUPjchFQ36hA_NCRWMTjPceDuGYptvHNfiYc2xJKpXC1zgleIR_ypanp3AxiM9ZBTw8xfVqDZoNHqcvIUhPJv6TzW54e3ZPpTxEqiB2AVoQmCa5begPjQ74-U2e3iH9OHRDy8n8KOlXmPR9bqHIJzVvAv_tH-65FetHzHkxfF5sEc4X9Mof_2jC67LKOwBoCrNGbXMTx0jhVbqum3O2EZuaeg-m3tchgOwjKxDrWvWMEjQO1iBd7ZGbOhPl5Ggvqunpjea54Vup_YWgPiVI_LGs3q1hOozf8KIkK_2anm862aqIm3UacQnsoiaXMIcuRUumewir2hF3E8EjN-YDVp30ucyhPKdZJbZkwe0aDoD6lZfLah9R0GytTm-3tM6SotINITn46VmP2KASmn_QQYJQQ_UxhU9dHV6-1pqvyPRJ9TeirLfKw8a3GjpXHHxTb9RLXaX2lOFtyngVbxqggh2Tab3Fr1Mgq9_Fge3IeUWlFi4gmC7JihwuCl-X_GB5itoqDaPMzVJXDKh7bOKNfndsT87Mm3m-y0UeZH481u9jm25If0_vutVpXRq8SWFHR5hZj943vLkWrcLsMw27hvjWA3sVml8rXE8CTHEc1RUEt_CsolYFGyOaRngY0KcFpgGZmu17rnyRINGAbdS5yrocUMlc10talqZAvYV0pV5_QbaolIG36aTgUqMxwxNhCUPs342R9kBctYI4FamXeK6TDVFvbEqO53uo39ifaZAEHvzVcpzhTCctyHtaD5_bXawVPIQpX7xcVsoSJCLXDalE4_R6JchKVGqqhMh636PZaUaVMokNAU_KRFPu8Oqy0niNOj-C_fiSSb6T05wsCcxOkJH6TlKcnr4Gfjk9_dr45jhjH-L0zBTAEVqA3idlVJ8qoAN1cDqE0kSZSulpq7HssqKNiOyOk779RLq_h4FABnebf6DYDAp-3P79fr6CpmMoGoF58LqA2TbZr4fKoM7_aUyGJ5EJkCKLvFCyPHS9cfT1_BFzHX2xfsRcR1-JHzHX0ZfZR8z1mZfCd2d89mXuMQdx_OXo3dnu3vg8_SrxCFmfcQd4zOyfe492hD6OuqN6SDaEKcDuYvOgd99-_wFnPTRs4oeHhk1c7NCwifccGjZxjEPDJsZ-cAujBR8aNjHNQ8MmNnZw2Ggsh4ZNzv_OsLcTmyBiHRkv3X79BPfbbAXQj-7dm7uCnFfzumtV7fyCssGMvSh5lwn1zfTHFYgcmvyMl9Qn21GfgoqAaZO6Fem6KpAEzygdvlvT9eHF3kIYniB7bjQk66HoiMC-poIKgHFacfCGYtDQS1C_6VYET5sar-eooVDl0a1DBySIKdKiv4boV9ApTe8IeQ_rL8j79MehP4niD0UmMxXD7SggqW6ZlDWmhDyjK8Kjr2wPUC7Nle2ftQb6_aqTKlK97wnQNbLcuZ5TtelnbmC8CR7vPaf3wR9-xwS_Y4LfMcFvFxMczysZeBXDbOe28-l-5sRjNJIvwhWBoG4UxI6VQmKIGoZRlLgeTC2MgziMXd-L3MANfMfxnJhjJ4kb88AOPeFhWHpgT_fQRezo3A7uoYsMLPvfCl0kSt3M9cIohCBfji4S3EcXSQAxHuSM9AwR1VmkjoeU3War4QaFyyn1YYIy1HS9LJt6r1P-SxNKstAKYFo290T2eYSS-3L-tLmlCSUG9gy4C3qrVnClHr4MkQrZnm5pqCVGJ9HfsmvyiW7k0qrDNRUtR23u2yhqvF5UN4hpKrbteKtFkJCuh96tRTVeCWeiFCv6GzOYkAAa3U229VZf9hSyv_7PDvEXOIxQ-CLzFKPrAZbKsbiV8Oq6fqf4NiNkBUyTtblRg_nIZaUMqNKX0uXujN1lwdRbbPReKkyPs4j4cosKwyZMmOlt03F0GIhFqz-MgfU9wSDUwRuCzLGCzBWeb6WH2CwX-3Qi2FZZKjoLgmRb_LxHWtG3avDqeuDsQC_NDexCEqFFeS7NN9PNW60c_cXA99ng4nBbuoxuDuzB92PPtm03s73kYWrLvoMhCaquPqQo4QywT053UYk570rfR-BRIsq6WqlLGxJnvCcc2sPnKF4GmsxtJ71Nl3mcK5OT391HiFHOcoBJ808nzDjIBrnIuZM64hBhpp8U4pdP484ot2aLqV_j2y2nVnQRffUtlGO3XGruh2FfaaIHuX7v0n2SOLuXpGMc-Jcm6dx29H7PyC_fXr5Rl4dKnP9U96Q4WqhJNdMpMSqym4agw50lbA5OoxgM5o5dXeGla5F11ETHOWyg_bZuTJh_iBx0aXxvPvGWfZ7dcIFD4WeaG3Ta0DGfaa7BlAOkvHtHd26vesZdL4O6KMLpGubcwlwJKYFeHcH4mXDsbhN_JiEgq_H2l2EBJSn-AWAATs1-SRYQbdaY4tmyuhgPQnGAYMWal0H3M9DQhAUEHJCup8zMdxy4JVc8C0M2XVa6F7JJqNtAdwH7upsc0xFEoWXVM4WUrv91LKGI577jxhb3Y_55LKE-1htz6XMY0U4V6UXzUKbEmsueFMUoMEt9HX4nH2BFUSntZbzlvwxpSHXNBopLhlA409wl6F-kI29poBH1tkK_0kTDYd-iE7ELPdCISTG22Gw683cKeEcX5rLiW7kmo60yAzh1ENGEWzbyZM7Ya9E2O9Vya3RTjj4PXTrVNJPDzbVZ28j0FxVfviXQs2B_Nuj0DtVIXcEN1QG5ybbbo00z9ndyBqz7dwWXCe8hLZPSSZae163dTBNuIKDuMgKualle48c3jRAT3lECT7-ZNt16nyHK1VlP_5xT2LoRk1LFEJ10p3ZmAlSx2ZbKerTRjWb5yxCtBkivaBN0yCphNCOz8HfW1a-FdRXkriXsMBbcio5iXT1MtkJWIFjcTmh2unO8rJ5PwgISqcuyfqfmHeoholslSEAAzrDJl31DngiW1BIg8-nP626jmtQ_zrRq6m7btwYe52ER90hOKFiawDz-nYxBNwo-PsTEOoKB5SWhE7meFVlu8jAD64LcIqcO2NzcFexxxqgK0XFU9mVJVymIjrKLsi90VumQobdg9tuHUAUcStXzn9Ywe5s0RK1CNQrSHp6jXJ8YPOX6VuE3Ig0M_OK9Y6S5-vH6KM_G1KjpdQuDVAfyCmLGQDwzJL0JD0clErl_AFRILavv7X8B9coPA4dHEefh2ND5dVKvhrxBUugSCuOnNdSdy7_fEGmLXobhbeAzeLuspSxJ3ZuiL7-RiPiAThQhtbih2XurVjXNGftGtdM0chlr8k7dflLnxxgP4EsGH2b0_3YRFMAhBM_-SdSxUHgouwX1Y50nUcceaIfcZpTtcbyW1WMkr9NTA9omlK8eWz6b9qUn7M9vLrcAgXmRKoSFo6G2yvC25pndRwF7--n_AUbzc9s)
