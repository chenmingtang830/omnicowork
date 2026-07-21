[//]: # (ob:4af85080)
# OmniCowork product spec

[//]: # (ob:e6040453)
Status: **M1 direction — 2026-07-26**. The boundary and terminology in
[POSITIONING.md](POSITIONING.md) are normative; the sequence is in
[ROADMAP.md](ROADMAP.md).

[//]: # (ob:97f0e50f)
## Summary

[//]: # (ob:d889f27e)
OmniCowork is a local-first durable work-management application across agent
executions. It sits above Omnigent: the user organizes work in OmniCowork,
while Omnigent runs the selected harnesses and capabilities.

[//]: # (ob:9016dabe)
M1 serves a single agent-native user. It must preserve useful work state across
a failed attempt, a human decision, a harness change, and coding plus
non-coding outcomes. Showing sub-agent fan-out alone is not sufficient.

[//]: # (ob:c5e6976d)
## M1 user journey

[//]: # (ob:e31b7273)
1. Create or bind a Workspace to an Omnigent Project and capture a Work Item
   with an intended outcome and definition of done.
2. Select a team, harness, and capability references in a Workspace Pack.
3. Launch an immutable Attempt through Omnigent and observe the harness-native
   run tree.
4. If execution fails or asks a consequential question, keep the Work Item
   alive, expose a Human Gate, and record the person's Decision.
5. Retry with the same or a different harness using a structured handoff packet
   rather than private session state.
6. Attach coding and non-coding Outcomes and mark the work done only when the
   intended result is accepted.

[//]: # (ob:0fa95968)
## Functional scope

[//]: # (ob:789a2471)
### Workspaces and work

[//]: # (ob:80e614b7)
- Workspace binding plus offline provisional creation; backlog and board/list
  views.
- Work Item: title, brief, state, priority, labels, intended outcome,
  definition of done, configured team, Decisions, Attempts, and Outcomes.
- Work state is owned locally. Execution state is projected from Omnigent and
  must never overwrite a user's planning fields.

[//]: # (ob:2f74e02f)
### Execution

[//]: # (ob:61bad7ce)
- Create/attach/stop/steer/retry Omnigent sessions through a single adapter.
- Parent/child run tree attached to a Work Item.
- Harness-native fan-out remains inside the harness; OmniCowork observes it.
- Retrying or changing harness creates a new immutable Attempt with an explicit
  handoff packet.
- Live status, transcript/log link, error summary, and outcome links.
- Offline, unavailable-host, auth, failed-run, waiting-for-human, and recovery
  states are explicit.

[//]: # (ob:6855a40e)
### Decisions and Outcomes

[//]: # (ob:5ce5a994)
- Human Gates have an explicit question, status, resolution, resolver, and
  timestamp; resolving a gate does not rewrite an earlier Attempt.
- Coding and non-coding work use one Work Item state machine.
- Typed Outcomes distinguish pull requests, commits, tests, documents,
  spreadsheets, presentations, datasets, files, URLs, and concise text.
- Execution success never marks a Work Item done automatically.

[//]: # (ob:09f07196)
### Capabilities

[//]: # (ob:3ca997e5)
- Discover available Omnigent harnesses, hosts, MCP servers, skills, plugins,
  policies, and deployment profiles where APIs permit.
- Store references and enablement choices at Workspace scope; permit changes
  without an OmniCowork rebuild.
- Workspace Pack import/export is a portable manifest of those references and
  team roles. It does not install, package, or execute capabilities.

[//]: # (ob:beb3e29f)
### Omnigent Project binding

[//]: # (ob:ebd0a8c9)
Omnigent Project CRUD was introduced by merged
[omnigent#2765](https://github.com/omnigent-ai/omnigent/pull/2765), with session
membership, UI, and `config` follow-ups also merged. A Workspace binds
one-to-one to that Project and delegates runtime identity, name, session
membership, and defaults. `omnigent_project_id` is nullable only for offline
provisional state or a failed binding. Project memory/context remains
unavailable until implemented upstream.

[//]: # (ob:817f6b8b)
## Non-goals for M1

[//]: # (ob:4afa4a95)
- Team accounts, permissions, notifications, or enterprise portfolio PM.
- Rebuilding Linear/Plane sprint planning or Notion-style editing.
- A bespoke plugin marketplace, MCP implementation, skill format, or agent
  runtime.
- Reimplementing sub-agent fan-out supplied by Codex, Claude Code, or another
  harness.
- A separate scheduler; future Work Items may reference Omnigent Automations.
- Lossless transfer of private provider session state.

[//]: # (ob:4a84856a)
## Acceptance criteria

[//]: # (ob:691f4b79)
- A fresh local install can bind a Workspace, create a Work Item, run it, and
  return to its Attempts, Decisions, and Outcomes after restart.
- A user can add/remove selected agents and capability references from a
  Workspace through the product configuration surface.
- One genuine Work Item survives a failed Attempt, waits for a human Decision,
  resumes with a different Omnigent harness, and preserves both histories.
- One completed item retains at least one coding and one non-coding typed
  Outcome.
- An Omnigent failure has an understandable next action: retry, change harness
  or configuration, resolve a gate, or inspect logs.

[//]: # (proofpress:meta:eyJhcnRpZmFjdF9pZCI6InBwX2VkYzkyNjRkOTYwNmY5ZjdmMzExY2Y3YyIsInBvbGljeSI6InBvcnRhYmxlIiwicG9ydGFibGVfaGVhZCI6ImFiNDEyZGY1IiwicG9ydGFibGVfaGVhZF9ldmVudCI6InBwZV81Y2JjMzM1ZTJkNGQ0MTUxMWE1MjNhYzYiLCJwb3J0YWJsZV9saW5lYWdlX2lkIjoicHBsX2Q4MDhkZTQ2YTA2ZjJlZDc2ZjllOWE4MiIsInByb29mcHJlc3MiOjF9)
[//]: # (proofpress:discovery:Verifiable revision history by Proofpress | https://github.com/chenmingtang830/proofpress)
[//]: # (proofpress:capsule:eNrtXNly3Eh2_ZWM6odp9VSR2BfqiZbGM4pQtxiSxvPQVLATyAQLQxRQg0VsWqEIf4S_0F_iczMTS7FIsEjJ7bZHL2Iticybdz13KX1a8LrNM562F7lYnCy22wsp0tgJPBEHVpDFWZi5tp1mYbpYLpJK3FyI_FI2LdY2a-74wYnwhe85KdZ5jhvbQeraIuCO6yS-FYWxdIXvWjK1RGRZIY9FZLvSsgPP873USqWHfUXepNVHWd8sTj7Rm_ai5Zc4oeAtHbXEi0QW-ODfZJ1nOU8KyWr5MW_yqmRrrK_qG5bcsLO6qrJtLZsGz2x5esUvJV1q5-O6-rvEdbuaNly37bY5OT6-zNt1lxyl1eY4Xctyk5eXLS8vI9c63nm6lv_ocry-6BpZX6RV2cgSvGjrTn5eLtaSExN54tmOyPyF_uRCflSLwFx54adJ6rq-dIQnPNu3be47Lk8DoqyqW7raRZGXEpT3EikuwLpISC_gkIgjRQi5yJhHjr6Ooe4i5dumK3Bhh-hMq1o0i5OfPy3M8Z8WkHJVN_RKfy3FRQKW_7xIKyF_XXzADXptwMGiSpvjd2d_enG0EYvlo_SEt22dJ10L8VwkvMkb4jSvS6IS30GmUm3ZteuqJnqu8pJ2bW7wzQbflHxDgtN0LRcNHsRei5OyKwpQma4hG6lvlxRVeoW1Hs8iKJyF5RBLK3-lO7zZlPmL6rqqrxgYJbq0Zc1WEonmRC6EImVL6iSv8cl37P6H2pstkUVChYIsPi_H42VgeZbnu196_LuWt11zwn744UebCahaSlxk__Uf_8kcywlWVrhyrB9-OGLv15IlVVcKDt3npWCtrDcjjVte8x0C4zCzpG9lOwS-6zYbPD_Lj-_YuGqGASKK4swJ5WP3n_Aobxhn2I4Xqyyvm5b9DZ82sGOpLkhrVhtewjQ20GjGt3PXhYsR8BqPJQdch2V_lERKgzvC0-C8sl2VvM0_SkZ2f8RetWzTgcANvyJPxAu8LdoZclJfBnEYiB1ycBZtx_5edbCNh6Swv3pOHV07CZ3Qfep59hF7gXu1uP0tKcDLtF3dfw5OyA27hvfElyzHSaUYKSvgmnfIsjIe-3EQ7ZD1r12plBxcRBjYygf4cMfyGUaEUcwdL7R3Thxu1AyKNX_od-zuR2YOjiwZ2F4SfsnBqwnvX7z968vnLEFQK6pL9XRS8VocE48ZrW-OzsvVKJSTGTE4WehJy9n1BX_6VabKZT_EiunCGQYEdsJFmMrHH7IyuneMWMHT9THi-xb_SFkf17KFuyOfQUbJTGBoWLuuq-4SSjinfHFmhXYc7BD0gm95khd5m8vmoYvfWjtzdzflcRxK_0lHrdhLg4cY_8jzQsGd4comjspmydZV0-LPjy_OtM-qm-XM9ROZuNKJd4X-tivbfCMJOREqYm3NyyY_RAtmn5zzTImweJTGX4GMXyrDlIse1OXiF4oi1VY7iCP2LzKr4Ky6bdNCpTbDAc2Mr47sMAuSKNmh8KeqXF1WvGgYNoQvfsBJ3bF8hifALtyDZ3zyiSv2nm7H0xSIgHRiCzCQa9tYsrICdMtT3uq32A08k_W2zhvJtjMq4_HIi_yA79B1mqZyC3AMn5TWOfbJ-QPMuPuJOdcR2xlcZ_wl567YKcuAi9caUSA2NS0vCsSvEs_fDm3Lnc9us-TDsgfRC7IygrV6OR2pvulRsbxwwyB0YtvygNiTwPWk51th5JH4IAelcAbnM4PzGTKO9GpbIXqqtKVWJxHU7d8R0v1ACUKRpzeTHaZJw2QTlY48MZ9oqqy9yCAQpR8mbWkS-8ROYu7GnhXEIojdLHGgsambwlhi33OjJEbSg3TJcbPAStzQcWzb8lNHWKmTplZCbgcCaFX6oaV14ljA8vTJYoC2wXvbP7G8E9v5o2WdWITmDccJRNlpmKZRDF0ZP_30lXIWpXs6pVjzZq20P5V24nnAUaSJao9JlmHU8pH5gtnbibmHDDi2ZCz7vScpRI9XvygZyMsKUOEGmn9e_nz25t2r96_e_PTqpz-DNx--333_jEHP4CfqjUK5zxFPJWLKPzpJ5gaPqvZ4--b05Y-nZ-r58fWzozt8ac_C2HLTxJe2m7j9NSeJSM_CB1KMfrMshd54XKbRsNkk69jPuR6dT2wL4yXJ5Z6X8D1ZftnVylgJ4OcrlQsw2aMYlQkgUOGgBAF7iNInioEKbFf1JS_zf5fNeamJKicKs6R15Rjc605hGeJ9AWFLoZOPpkfeA36Y4bkvYdxuZGeWHww8H7OhMRd4cp7Ts0HdZ4P4el4W8jInLik64bLrqtC4pUWqjiOyqhDEjMxoJoH3HrtR9lB14H8L2IrIXV6el23FEnLGGbwgO_uRNR08_pJJkbdVrUJYrSHDDCMihBCRuFYQRQMjJnnYqHwHZVa94WZRHIjQS4ElB8Mdky2z6ZekTxA6uJFWuNt56Ryxszy9UjEbdyd2TtT4D40WGphK0R_bj4Bx0JYbCC6TNVkydJAx9j0A45I1V3lREFIousucYIGKLjnhSiG3RXWjbAIOLcsL-YzUdnqVM-QhIM89YvBRNWTHdKTq6TFwvFfs5ywnJbrpo2y6zgthtIh0Hlt5R-xvvE3XSv3xGTCghMRB2pYAG9lYo9zhsQKHgADbFregrIC4QzkCFi2JC-qWOlPQrGWlvO7Vi12TxZVSgtE41j9ipyrL0OfKBvrNoH30bpQQsXZDBg7X0KtrUZHdqIWDP1Anm4Lk0R3AyihRyFMvoNofsEGvRJPUeNTMw3Ld3j-6YRpHmecHSr_VrpP0d9j1Ecms2dmy7JC7XpLaftTvPMlvzc5flK2yNm8LyDupc5ktlajxDhCkAta7WTJVAW6WezayJJb3jloKZQlLQlZXeDPIpVF60T8zOVudo1KG6xIPqGBR3ByNOe64wuQYWJXV1Wb02UbhlJ8sJWVtlLpdE0SF5pFjgZluC16WpC5ZLgvRzOiGF0ahY1uRdBOv5_UkX59I8YE83OwH1xRYfii5kwwoZpKaD7J7eso9xA8B34aoQcw9U97gWNn5YM1Mb05SqqYOUD3xmqKOtvAlG038mPSHxAnnX9dk6Bop7AhULdBSfZNlBHeXrCsHX7iiRBkPdO1aP5bhCylWRJcSb6Pgj_yV4n_ezggnyoRr-X4C2DGY2KSsMBHOw7UCs6XMkiTiUWCJ0bYm5YNBPk-vCey5elLX0dsTQ_Y9fkN-Ekw5PXvV6GyyVfx911I-PUYU9bgsiR71eLqucvXxFG0p3_XcbMNM9Z6oGEL_FBRh96SD3gxWOoYclm8oqzmGqPBHA7whnQKUyzMJKySUAT7cJpMOVIES4AQ-gMCNqPAV0rI-OwSPdNdIZ8nKwOR9wGvPcl3fC2zpcifIeklOii4T5Xhs7cQcgKBhixA5uQiGsDEpp5gDvqQq0m17vjaKp1CViVzo6wI8UMEYDtNk1rsAx3gBwLc1_wjvjfia4T3Sh56u75ww8D98f0frrV-x4vnw-ngLCHhMjzxjG1lfksoi5p6Xw0F5KYgkxGa5aqsV_vQBvN7lM55Rug6wqoy-_1rIjCPsK-RdzyFKYQcydG3P8rPBl06qRWPcPqz803sAOBA3llGa8WCSZ_YVocEDPL3EA5kCgOcVkLQyqrfawCgevabaQH18hvgEO1Up_xissM1PFW25atobWBhBUHyu9jiFhJtthbxAuxWYX30lWzxL1RTyP7BV7RQUVcYNEUOQZCoSFf4jq-yxvKaNOqw9supKJXPBlNKQN1Icpa-08inFLKpqO2OYaSZEIkLIzndGBg-lrVFsBxeqhnDguV4axjwMxtg61q4GyT29EqUD5FKFUK5hxph_aYRMOo0YjdSlV3uDfsYsgihQGQ4dyYVATFdodjbLnOYNGvIoAkZr7wEAHdkXPoaUWWOnrs6w0sh1qypmIyjrETkMUW44NIga-uTI8RUZ8S4-OJ2kyRS_KYmCGCh0dACESO9BvYoDGrEpX1ROomUJacB8epj-vcI1SxONdglX2tlnHgAgzbM97frwmfTgjtY62cjtxrpq04M_-5_f3YjXcwaqTW6-eJuDzlr8Dnr0SlWe1qJ_Wo98Uwm4NilmKvaH9Z4P2OiwrvEBGz2u_7q_4V4p_vHtxAM2PbRFd8hWke9zz9rd6qVMc50sEHlvTPb1UGfp3qdmOgZ-Kn1gZu8Lj1-xv3SAkezPCh8AwJAfGRIDpmxSxzKTqMCtV4Xi1qNbb4M369EXARm61wzbD26oPWXzPSV-ZFvqEC15dGPnvk3hI9OC55t7Pczt5-_xF3PLJt5gbtnE1ueWTSx4btnEJmeXjfa2o833GMW9ayaqOXvHUcnmlk00Zpb4UQ32ln2YqManxfWa-l2nJuqXK0oWkZ0kCJs0oweQZGLWBLc8J0APWDtNKXlN3REmTDH_eqz98LSu8LiBFJRBKw8get-xHE_QIW1pitxkTsclrEG_HIpLS110NLj1tiHCFzU7uQn0HgH2iHpaB_cYZ4YITY_xRyrY9zCJQAZNV87crZYKuBNa1_fb5L9SnQYmN5bNqFBuBiBpocqF-3bl2JybNi0_fcMB33DANxzwDQf8T-KAwwcw9gYQluO-J7b1-e5hg4cmL77KeAX8eGZnThRHgQdu-8JPMi8VQeQKJGwyDVLbdzPLzfzAc9PMjXkcSOmJxInxbRoedLs7Zi3s6MQO75i1GGbY_-_PWvhh5MAJR5mMxZfNWgT_NLMWofDiJPZjCDF82qzFFGrdN2VhsJepA47duseMVbA7pirOy-t1Pm2Q7M9VDC2Tx4xWCI7gG0g3dLOvNlpBv92g1fRx1hX70PS85KZh1RfMlgR7d5DccgqEFeKaolSq0GKbO7DqEXu3rq7pk6ZLTFWxh9m8oCJcrvsjTZdl1C8q29964MJyHT90Aj_ObOeQgYtKdwR2phWo3VjuQfH75jFUE_--mQzTLoMLV_0a6jUJ8EmParxT2oW9dBfaSGQ5U1e9d6ziNe-QGCgKNptON7hOzQTD7ekK3QpNtBqRlpuDjcLpcQjTg9WTFq-ySRmWlKtR9fjminRW_aqJ3FGb82KCda6k3O7ORaideYEzlgSOqOXGJ8ipr01TiVNXiRFIqvIPzQDt9ADG23FUQ9ko3ygxcrjhTHFq6HBCbXTW17Q1fL_q-EPdRZVlqnMnW31ZTp0cPXuEMPuR9MIUKLVp4dxgGPwwNkG0Tkykh4k6G-K4MdGmrJMEzqqyuNGzJKobhVMHVTFTJOQSFaSR4v_RLIgvUwQUJ_RSyQ-bBTGQU3kh2Ivqz1P01r_fw3VUnouX9w2MEHe_-szIvg0v9-dIXo6ZsjE-Y81v_hknSbhI4jDy3XTEBL_HSZK_7Hi_IZ7pJhO53CYXO37y-RRWGj9KHWXTtwLRphmqQiu9HmKtumpjJsz2PXUfRfrMkcS7669-09mXce5lya656uWukL2tFJgYvTXViojSx83GBLEVpb4bZTwb1WOsBkzU7TGJfY-8nIzzIElsQNx-80muP-je09N2_RpXH0YIqTyHhZvtc_OdDj00OzAOjtTS2CfO4XWRw2iN8JVIXtwZW5SiwZ5325zGQWyg2Hmpm6bvVf1tCEX002g83-XNmtFYBDNtwoZc12aT04tWv0d21qkinXJ2DVAmF81aSjU5QJDTtOVpKW95o75Qgz9L9te3r4cqZ5nSBAHxVxE08WYdYhtMQDsqCpDNzlCrCpJQu4rSHO0Lv81VfZuresJcVRBLW1gydoMonJ-rmql2zSiKE2I3bmWBG98_VbW3NU24wolSPGlNc5_-CwJd9v8a006mj2Ci5Hm5kZsEarfOt7DQV1q_ftGI5Reary-q61W3hUSKpjJkAOLewmHQjttjUnw3Idofj0K0xAsCVNTzX95NkUmL1BzVEbt3Bo2mA7ie8QB8psqhAYTn5RQRak-ocgCT-hpJHg204vCqvjk25cM-up-Xk9jH6ALFOIeEbfqRt998yEsEoSsDcj-h923I660cnru7-GBGDZVJvaARkyV7UfAOuI3e6Y3BjjUNFrLeTxuSG0kipZSPEGJXyPo5yzqV5Q_hqVG_Rhj82Og5Tk3Eqkq93euqaQqKcwqWZfo3LH1OqVSWfteym1z-L0yi-UIErh3adiqtp02i3S6a3D-HNvmVxTh3RsW6MUWa5E1TiMc4jYISmqIfjfxOBtPewCZwSpfvYrGu_pjrGp7xQKd98Y2Qs7b5vgzXX3epeQKYLpv-pydjDeM2rNC86et_DRJePKB_PJKbzJJoA-dgKsSMnAgDy1UaA7ddSN6osddpCYPeTqCm6uASWW-m04AHz9JNhuZO2O7EnLkF7U2p0e78nAHTBi7vzdPdNU734fN_A-9uQuI)
