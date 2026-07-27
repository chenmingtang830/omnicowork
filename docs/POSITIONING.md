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

[//]: # (ob:6741399a)
## Verifiable outcomes

[//]: # (ob:fa105004)
Execution continuity alone is not enough: an accepted artifact must also retain
independently verifiable history. OmniCowork therefore treats a Proofpress
ledger as the evidence layer for eligible Markdown and static-HTML Outcomes,
not as a detached file-versioning feature.

[//]: # (ob:731284fb)
The durable loop is **Work Item → Attempt → Human Decision → artifact ledger
→ verified Outcome**. OmniCowork links the artifact, ledger version, claims,
and verification result to the work record. A provider transcript may explain
how an agent acted, but it is not the authoritative provenance of an accepted
deliverable.

[//]: # (ob:93c7e77c)
Proofpress's ledger format, local artifact, and verification path must remain
open and usable without OmniCowork Cloud. A future cloud service may add team
coordination, sync, permissions, policy, and organization-wide search; it must
not become the sole trust root for a user's work evidence.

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
| **Proofpress** | Open artifact ledger and verifier for accepted Markdown/static-HTML evidence; OmniCowork links verified records to work. |
| **Plane / Linear / Notion** | Optional sources or destinations of commitments and knowledge; OmniCowork does not rebuild their full PM/editor breadth. |

[//]: # (ob:0142d19f)
The user-facing center of gravity is the **Work Item**, not a chat or session.
A Work Item can outlive several attempts, switch harnesses, wait for a person,
and combine code and knowledge Outcomes. A session is evidence of execution,
not the work record itself.

[//]: # (ob:e549a49a)
## Default user experience

[//]: # (ob:c7216a46)
The normal path is intentionally smaller than the underlying architecture:
choose a Workspace, describe the work once, and let OmniCowork create the Work
Item, choose the execution route, bind runtime state when needed, and surface
only progress, requested human input, and results. Board and List are the
primary management views.

[//]: # (ob:ef110eaf)
Teams, Workspace Packs, MCP/skill/plugin references, Omnigent Project IDs,
hosts, harnesses, and run trees remain available as advanced controls and
diagnostics. They must not become required fields in ordinary work intake.
This progressive-disclosure rule is part of the product boundary: openness
means the user can inspect and replace the machinery, not that every user must
configure it for every task.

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
  accepted from one or more attempts. Eligible Markdown/static-HTML artifacts
  can additionally link to a verified Proofpress ledger record.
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
- Making OmniCowork Cloud the exclusive verifier or owner of an artifact's
  provenance.

[//]: # (ob:62eebab7)
## Naming

[//]: # (ob:534d1763)
**OmniCowork** remains the independently released application name. The UI says
**Workspaces**, **Work Items**, **Attempts**, and **Outcomes**; the underlying
runtime object is called **Omnigent Project**, and provider-specific trees are
called **Runs**.

[//]: # (proofpress:meta:eyJhcnRpZmFjdF9pZCI6InBwX2VkOWE5ZjlhNWNlY2E4ZmU1NDEwYTM3MiIsInBvbGljeSI6InBvcnRhYmxlIiwicG9ydGFibGVfaGVhZCI6Ijk4ODIwNmQ1IiwicG9ydGFibGVfaGVhZF9ldmVudCI6InBwZV85YzZiMDVjM2JhMGE5ZTE4YjU5ZGFjYWQiLCJwb3J0YWJsZV9saW5lYWdlX2lkIjoicHBsX2UwY2FmNDI0MDkyZTg1N2ZhOWIxOWExOSIsInByb29mcHJlc3MiOjF9)
[//]: # (proofpress:discovery:Verifiable revision history by Proofpress | https://github.com/chenmingtang830/proofpress)
[//]: # (proofpress:capsule:eNrtXetu40aWfpWC82NmvJLM-8UBBujpZDMN5GL0dHZ-RA1PsaoocU2RWl7c8SQB9tc-wGKfcJ5kz6kLWZJlWbY7mWyWQZDIEll1qupcvnPOJ_GHM9p0RU5Zd13ws8uz7fZa8JSmeUpDJhhNchEGrkP92DubnWU1v7vmxUq0HVzbrqkXRpciSX0RUZF7LHG5n-UBpzlcH3h-kMdJJrzMST3XZU6cpzFPhBeJKPVTQfMohRcwLi9aVt-K5u7s8gf8o7vu6ApmKGmHU83gRSZKeOPfRFPkBc1KQRpxW7RFXZE1XF83dyS7I1dNXefbRrQt3LOl7IauBC5q5-2m_ncBy-0bHHDdddv28uJiVXTrPluwenPB1qLaFNWqo9Uq8Z2Lnbsb8R99Aa-v-1Y016yuWlHBXnRNL36ana0FxU1Mk8RzIh6eqXeuxa28CDZXXKcsypyQ-Rl1aCrcJAtTThncBpLVTYdLuy6LSoDk5kTKa-EwmgdeAPsokjDOaZq5KXVTtRwt3TWj27YvYcEeysnqhrdnl9_9cKan_-EMTrluWnylPhb8OoMt_-6M1Vx8f_YeVmC0ASbmNWsvrr75y5t3b775-s3XXyw2KORT1IV2XVNkfQendJ3Rtmhxw2lTobDwGRytkEP23bpuUKybosJR2zv4ZAOfVHSD56fEm521cCOMdXZZ9WUJwrI1HJFQi8zKmt3AtUES8NAJKVwOp9OJ73Ep32yq4nX9oW5uyLZuCxQIDhgu0RNSzqUkW1Qq8QHe-YQ8eE93t0Wh8GTxjZ9m4-R5GMGpeukLJ_9LR7u-vSTn53gXXEzglHnPOpLVfcUpKPs__vN_iOd40dyJ555zfr4g78AOSNuDbIOIW9rQHfnCLI0zJ8525PvrmnakgH_boxvyCdm58MguBFHg-pEQz5jl_NzaLVhPtxbkr_C6BWMWhFac4CfzulnRqvg7xb0kJb0TDQG1eHjdlLMoDvP4GRKhPCuwH1J_qJQ84nvBpE7Dbmdt14CPuiRarUU7I1pL4dURiUSY-0kmzf6pEv2RXJW0EhdfopdoyIZW4CsIeK5N0W1A0nZBvq6lfOqjltxU9YdS8JVYHJHIDcCIHZ4-Q6I3eAExO_W7luQlXbXrYkt4vcrrmhMKXqxg6rzwFGlFCphj1dBjpxaJJM-c3T262rOER3T2wOVHNDflccADKp4944_kS6mNP5LXtAI7Z7SEQNVuQR2KrCiL7o78uKx-JPP5nOj_4p9K7S3nIuPAjmiOG3jcTfNni_YOVBeD1hy8N7oUBkeFdpMTOIVblEzb2_k5Whx5Ay74_HxGqro7pshZ7CeOl0c7cr2uG0HqDOPsY05l79Ijh0MFZ14ikmfNNNfLko7k_Fz6T0p430gssbMvMDYF02pIXjdkVdOynY2ClQA29lQmSDyANPdcvnQaVwpsGGVH_X9kPx659cj-RNTNEifhH0USy5gh9kDcEpzkRdN2c1bSth2Gg0tAdZbV77-r9R2fePERdcm9MM0ySj-KkN_C5CXoLPiofgueWNANeXX1hmxEg24PHU0LlgR293d0zFZouTkWJd2ceQ7Pd2X8_Hv0YOAKwaznUiseOciDNxzDDoAEndx7yaxz8qe-KHFkWHsNttwQKve16WGnNmJmwhT4pBUocnM3I1-9vsIT7o6oeOQJkdFsN3p-TTePQahPyHDRkXWHfsDdOPKfOLqNFMCeG7EBo1UOzA42iCAvMYJx0TIAo6AW9xHS-5nByGeQhGDwvmagTAqdyk8M2kX8TmM3FK5IQaLYd2JPuKAsuDmw5XJMDeOJhvEEEgp2s61BqWVW0siZEMKavxDBvkf8D2LfWSPYOYE1iMw2npkutHXeXeewt6LZNoXOStrMvaReQPPEoZEbRixy8tR3fJ_5OQ14FHOX504Si8AVLPa9MBSZB9HZ41EGu-AlIUO4D7bWyexCndalmwJGx3fOBqQavXPDSye4dL1_cZxLx4G79I5jwpGC__KyENRjfPeHj5uSSK1TGcOatmtEqzwJ0jTOhc9cuECOYSURWiGflg_ooV0nZgmNg9D1UzO0lSLooV-G9hvwzELq_RLhYFmA0UNe1M2ltyYXxOzOXJkOyRtpW-BjpbE0Qq4GEuhD4FAvxKOwg2GYOKkfmIVYuYTZo8dTBD1enKVeIJxMRDwa9nzMGvR4L0kGSFdvAdssKxNbFuAkAKeWomvhY0Fw5-pqJofBMgO4StJBAJmRrm8q-TH4QXSeavqqq5cVOKi8WPUNBMNNX3bFXLnXISM4soVO4ADcF24Ui2HJVlqyHwmfkW2s67ZrZ8uqhSVl9ffyQ7gQtn5GpGsp8C1cLxfbsr7DXGFhq_UwJ_4F4_QN6A3MNuw53D5AQ3gNDqRuwBDksCj1HDcQMxFjIDOMPMsKCzUK_ar5676Di0R7ZLuCSGB1BEIxo2a7rJxJb9dLUiFr5cvqj8MF435nd6AS5sSlQ3_1RqrIEbFjJ2GUisRPZECTYluJlRb7JfmSfEvWe0ANlxUWURRGpxKoNYXo0GNsy34FFr4F1QYYuyE16jfYegnHuLEgwZG1RF4e5CyJMy9LBo0dU7LR6E_LsYwduElEGQ99VzhmVCvt0qO-LI-C9YG1_0j-rMzkQtsIBORcsDtWCmMs4CVqgPcSBIFpVS3GVDCbm6Is2wu1h-2InkYrkta_lc5mtmNOlhgDNvnxgNcittfaNauMspuyXl1kNW04GAzIvqrkmXU1KoLyOcpXgWjzrp7LEWEBTFBjZ8bGLoz_bwfhPv8e3F0FOypXLwW0zehCm4yCVKTe4l9wdVv3DfgAVCWIOF1RSdlbzCDl_Li0wbw-BVWWatmIDDEp-pUCUipAPeTqqwvBMeSQDFAW79Yg2aHUV2sMdRMRxB4EH8qMxljZsNaYl6S3VEZM6d4Rd8h1Lcgr7fnhQsJg39f0VpiDh4Ps4P1tt-OB2RpWqmLCsoKj0e7WOoFX5mqUBuIxFxUoBQg5uB0lEQqqC9UwkizWgiCtKPNjPpOBHcVpQKMoNxtlpeejwT6ecxsAk0Y8jkI_4u6w9VYarkd8WW497jIGL0J0DNFuV20J7iKCl3axrOa7J6hn6ytAHbCP6CUrQJ9G_y8J5Kdo8Bl4xnyIWXdyqlYirxkGPtFc2HYlUUFR3bRoc3iSJm5t-84I8bk5MiNENSbv-pQv4FawSwHzFxUre5maKcx_IZWFaGUhchcWiFAQkDUAUsoC1A0lFNIjoCCgAaOn0FJ8o9Z5b9tRerwnL0p0WICcexkRZ-Tbt1_imhsV3VjRIghsQa9RDAU9Yf8g-o2wZtx15cWuQKBx1YOHGDIfCwIo5S7QX6yG_cGZGN0qZwUO9dLGD43IRYN2oRzzhfTG2hnvfDi4YxxuF9fAy5zCklq5pWBrFAM8uH-MlufnYGIgPiUV4GEb18s5cDSwONWEwH3S_h91dkO7xYFMefBUUeoDaAHHZMW2oT40GuDTizzGIMM09mPH42GSmRmsus8einxW8SYK3__-QFfMXDGnxfD6Ygvu_AJv-cMftHtdVnkPABrdrN62ufZjuOEVW9fNJdmITY21B53vKxeA-sEL8HWd_AwDNBysRrrKIjc1F6V1tK8q-_RG9dzQbavsBaE-Bkj437L6sAbVIfSWFiVq6af4-aZvO-lxea8Ql4BV1GgS-tBb0aHqHsOqbkL9TNDET-mAVa06lz6UlxSrxBY1uFuDAUD-SstltYsocLROhbe9XSdZUamCUDvY6cIgNtgSHH_YgwxcDebH6D5Vdnj1Vu18haqPW38rynorLWy8q8FzhYNv6o28qa_kmjjcjRGvok0DqOCOtKzewrs2kFX3woHdofGKSk5cgGAqJStyMFGw9ZYeTU8ht2Jxwn3OfDGg7rGIN9rdqTU5PS4PQp-KPOJhOubvY5luCH_Pr7rVrC413kS3ozzMzKD3DW1uRCcx-0zBrsG_GWAvXfNbietRABvHYV6BcAs-q7BUQUaPphAeXGDCAlGATI72FZW2iJBowDbyXNu6HFDJXOVLSpamgHwLwpW8_TXqotwMuBtPCkxqVGawRNCEwfffjZ72iF91opQJFmSB7_HB641FyfF8j9UbzZlGWRSAvTqeN5ypVYI8UHp4anWxlvAQVPnVm2UlNaEFz3WLW6Jwer0SqCUyNFVCcGN7ODqOKEMmsiHAkrhoyju4dVkpvIaVH0G-fUNaetfaMblFMGshI_k3SnF-_hbwy_n5p9o2xxGNi1MjowMH1wLo3UqjTKiAPZAHp1woDsRlSGedwrLLChci-D0jff8T7v0BBgIq3D7_QLIZJPzYf_8wX0HRMSSNQH_wtgC1bfivh8ogz_95TIZnkQkgRBZ5IWV5qL1xcnv-hLFObqyfMNbJLfETxjq5mX3CWE9sCt8f8cXN3FMO4vTm6P3R7nd8nt9KPEHWF_QATxn9qX20E_bjpB7VQ7KBmwLYXWwetO79-x8w1mOXWXZ47DLLxI5dZlnPscsswzh2maXsR5cwavCxyyzVPHaZpWNHLxuV5dhl1vnfu-y9pRNIrEPlxe7Xd2B-m60A9KNq97pXkNNqXvedzJ1fYzSYkdcl7bmQf-n6uASRQ5Gf0BLrZHdYp8AkwC5Sd4KtqwKC4ALD4Yc1tg9f7UwEl2cQPTcKkhkoOiKwTzGhAsBoZxy0QR801BLke6oUQVlTw-055FCQ5WHXoQckCEOwwrQhzAwqpKkVQdyD-S_Q-tTLoT4JyR8kmURnDPteoMW8xUprdAq5wBbhyS1bJkKWpXHEaOYmuRcnwvOiPGVjy_YztQNmvfKkCqbWbQFdLcu99pzMTZ-4gLETPPY97X7wDxMmmDDBhAl-u5jgdF7JwKsYRrt0vZ8OMyceo5F8FK4ICOonUeo5DCQGUeM4STI_AFWL0yiNUz8MEj_yo9DzAi-lsJLMT2nkxoEI4DJ2ZE0H6CJuculGB-gifpAlaZSI3wxdJGE-94M4iUGQj0cXiQ7RRTKAGA9yRgxDRFYWseLRtv1mq-AGukub-mChDDmckWVT71TKf25CCY-dCFTLpYHgTyOUHIr5dnFLEUo07BlwF-xbtQJTMvBl8FQQ7bFLgyUxPAnTZVfkE1XIxVmHNhVOh2XufRQ1thdlB5Exse3GrhZCQmwPfViLamwJc1GKFX5jBgZEgIa9ya7eqmZP0Zr2Pz_GX6CghCIUPJCMrgdYKqfiVsSr6_qD5NuMkBVgWlvrjhqoT7uspAJVqild3i3IfRZMvYWFHqTCGJyFxJc9KgyxmDB2t-k0OgyIhbM_jIFVn2AQ6miHgOP3gXwRhA47xmZ5tUsnAt0qS0lnASfZFX_fIa2orhpYdT1wdmBfmlvQixYJLdJycbyZKt6qzVF_aPg-G0wczBab0c2RNYRhGriu63M3yB6mtuwaGARBWdUHKUowBtBPir2oTJ93pfoR8FEmyrpayaYNijP2CYfy8CUkLwNNZt9I9-kyj3NlcrS7Q4QYaSxHmDS_OGHGg2iQi5x6zBPHCDNmUBC_fB53Rpo1ubDtGv7aM2pJF1GtbyENu6Ot4n5o9pUieqDpG5M2QWJxkKSjDfjnJunsG7pZM8SXL67eyeahFOdfZZ8Ujha2SRbTMTBKspuCoEPPEnQOjEYyGHSPXbbw2FrwHovocA4b2P2ubrSbf4gcdKVtb25Zyy7PbmjgoPuxY4MKG8rnE8U1sDlA0rrvsOf2jWHcGRlkowhOVzPnLnRLSAr0zQmMH4tjt0_8sVwAr-Huj8MCyhj8A4ABcCr_OVlAuFitiotl9Wo8CMkBAi1WvAzsz8AOWSwgwAFsbTMzP1DALbnkWWiy6bJStZBNhtUG7AXs7p11TCcQhZaVYQrJvf7nsYQSmoeenzo0TOnTWELG12t1MTEMaaeS9KJ4KDax5sqQogg65la1w-_FA5hRVHL3OO3oz0MaklWzgeLCwRXOFHcJ9l-wkbc00IiMruC7ONBw2Ht0IvJKXajFRB9bbDa9_k4B7bFh3lZ0265RaSuuAadyIopwS0aezIK8FV1zJ0tujSrK4euhSieLZu3QudZza5n-LP3LFwh6LshnGp3eoxrJFtyQHaCZbPsd2jQhf0NjgHn_JuEy4j0Iy7jpKIvhdSszU4QbEFBVGQGuKlnewpvvGiEs3lEGln5rF92MzSDlamHon3N0W7fCSlU00UlVamfaQRWbbSm1RyndqJY_D9FqgPSSNoGHLANGMzILJ9bVr4V1FeW-I9w4FdRJTmJdPUy2gqiAsLizaHaqcrysXk7CAiRSl2X9QY475ENIt8ogAAFwBp18YwrySLDEkgCqjzmv-4Vq3P5xpFVT91tTGnich4Xco9aiYCkC8_idjGFvJHx8iIl1AgMryGIv8QMncfzsYQbWKzSLHCtgc90r2OGMYRai_Ghr0pK-khAd0i6MvrBnlXIZagl6vcaFSuBQypq_ncPsLFITtQpZKGAGnkO6bik8xvpO4jckDQz84p1jxLHM9eooF2NoVPS6C41UB_IK-IyBeKZJehYPRwaSdvcAMJFaVl-5_wTqVRhHHk0SSuOxoPPrpF4NcQOlUCkUXG_nUPeaf78h0hbeDIq3AZuBu8u6bUvc7k1h0m8IRHRAJ5KQWtzi6EarZU6zIJ_LcppCLmNO3svuJ1Z-tPIAfOFgwwR_20WgAwchKP-FqGOxCCDtFliP9Z5FHXugHLLPKNvheC2rx0he5-catFmUL4MtX0z7UgOa85u3WwCBecEkwoKjwbLKcLfimZ1OAXsa2es3wOiK4sD103S3DWX9pJGp7j7yrerDdxz7ajl1ndBxgpfMO6YnOERR9TJolDI7UWFDVHW_Wl_KerQBt-pAjnTmYt_1kiDPXiLaO6uMX9b1FgWyjIT847_-2-Q18rXKakw6g28d6_T6LBZxzF4i4PizVOAAZabfDPFGJbBGcfVXXeTwbA-Y_hJN6I_bMv5obdfDFCrLnPa2XtM63hic3eot3TkxhGD0XvNs8ZDlHJ5CMUda65fHDOFjKNqoaiwiPFEWq0I2m3btA78a9pBVHJ_WVH8QYCvFwldqsYLP9VKVVUjMrlLCvmjXeDdWU1lTYFFCpqFGHOnwRUWxfvCQNRwW7LWsC7b6q4qybWNrMwTubk0-rAuZOG8KjTkMHC3rnhNM6gumkgXOJUYBnwMRQdcf5UJW-HNxhwR8mJM2yPiKc_vAfmch8f1Cue5HaCWZDx1WaTmLU_lrw8xf4rfPBy0YFNGUEMy52dqk3YX-PbfFqey1YUoAhjCD3FkF4w6c8Q7EMma52Ke2aXIZSF8NVmO1tlUjVLZUjWeFJW1gems5phZzSAisuctS2oGO7NMIX5mTuyxxPcopWlGep5zFNIruEb4OegX1dWvVcTQ2bHnTgbY18A8ep21NgX8K_FPgf17gP53Muf_7M8HMYhf5Px3mDv0ihKmAx0mcUNcPPD8KcxZEaZRlYeyAbXrMTcOYBkkeewxSlTQNeO77MRM-pRz-l8rfSHl0cbvMqfid41x63mXoH2BOBaEX-DxwJubUxJyamFMTc2piTv2szCmehjT0MuGIdPhRIAsRjiZ7Mr7TA7PUTRI3DAOWDJ0vC_INcff5AI7p73lDsK5B_fDHO5bVbhnTwtD6l7h39hoVW-QIJHTvg1rpwLLSoOiEnPkr2txwtAv9TXlwOfM_v_vqy6GPrgkRMqvnICoycWRXdq5jHHrmHGSA8zvWS3IgOuZ5zrxwYDNYYNUimrwMeo47rPZgWeGbQwo4tJt3dlOTCdbCAo56C_UiwWBlpUSTTXaSb9V9NkmtxRpBvsnAIBirArIphomhPHb0R4PHpKp1Lpl8ndEjKZeslxadyvOs9A4bAaN-LUF90BE3KpF-8DRSx02DMM28MB6-rm0h8xH7Phtnq5KE1HJVqwf3tRVKzfpWeTDNWbAO4jUm1LhtB0sXuG-A0yQfBH9WaCxegGu9q9gMGUGbwjhdBUB1JLB-F2r-ocD2EQANth5-rUJpufxKlxg7PF0jF1DXhnKELCjYDOXvtFlN7M5fHbtTZI7vBrFIItmPmtidE7vzY7A7B3-oCZ3oz3bDjeUHdaQdQr-JtBd2lDU-5NP74WiIWbpIiXa-syUT2XQim34ssqnPvCQUYZhzlk1k04lsOpFNPw7ZlHy-n2jtuP-hUalIpJVuzWmAZ8Sij7ewJlbrxGqdWK0Tq_X_JatV-BF1sihPItefWK0Tq_U4q9Xagf3Kk340AANUimhjyOPqRv2Ysam26aj9O4NCBlLPRJidCLO_fsIsTJ_SYI8385mK0DL1RhsC3UcQ9wh35uG7jvBnWOy5EQ2il86P6ql_QldWm2Xx1K6QthvUiQaTmmpP_479OlLuuo6g-YvFg-Cpn-0xYvLHELNW_dN-7c46yEeomppBNq5hPq5BlucaUNfFQ6d0eHDkwMmsp8LmDy3nEIZWPZYz4RTwMzTZP-HjFiBetarMoUr2WCGGA1s8tO2H57vquz0c05vfOxbrQrmHFaZG6Lvx2bcQYRC4KF4kJk3YR5DP6EH_0ekA9QAj71u4uiWQoPclx6gMAXB8IIMu22KPprKXaDJjIx7OZkTemsawXWDaKpWolU6xnZa67NNRtpbV4qdR9Y48Dtc-vAc2bKTv6ufybsTOQ7ZGpsvjHL3J1_xf9DWnMz_3CVS7hLCREvWLEMJSJ0uDhIuEhV7KHRAItD9gIgRo5Hohpfh87CygbhxSj-d-lCbwWeq7jLtZkLgPrOceB8y9xOethQc4YMMzqicO2MQBmzhgEwds4oBNHLCJAzZxwCYO2MQBmzhgEwds4oBNHLCJAzZxwF7MAXOTVEReEntukIzwfSi2jU7zSWUzE7NSxxEZbH4QDdjAqqRZp_TcmhjByFt04BkgxFwukT-AmQsdS1iz4fFf4-bUFdMJQil2QIOqhA40pGWFR42PjpWj7j7xu4HTR2JYYfXFVRIlU1f1yC3tlRSRDXALNjVNuXRGhgdkaU9SVNteAyCFBOHoZVlYviVLw1Q94QurESoNt8KwegjrEQhBMzdPXC_L4jFVGyuH5jheUAMcmQdvPkOAqyOIZQaaRaA7bvopxsNTH2VuwG8RjnLVT4DQo1hyvKCrCoYrWCs7inf2kxEl1NJVZkwpRMlRicY-gaGg0RtsPsuSkVW1nltV6waiB6qg-cL7oWeKXMqkvZL50UZQnchLy2DyGGVjQJ-jhDjygg1kPPh83TvzGGHwL_pRcnirwo7DU-yJ9hfqClW8n6icE5VzonJOVM6JyjlROScq50TlnKicE5VzonJOVM6JyvlMKuf7n_4XS2u_Uw)
