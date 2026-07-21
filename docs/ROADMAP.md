[//]: # (ob:df7b6fd3)
# OmniCowork roadmap

[//]: # (ob:831b3e9b)
Status: **working sequence — 2026-07-26**. Product boundary:
[POSITIONING.md](POSITIONING.md). Detailed engineering sequence:
[M1-IMPLEMENTATION-PLAN.md](M1-IMPLEMENTATION-PLAN.md).

[//]: # (ob:80ebfc28)
## M1 — local work-management and execution tool

[//]: # (ob:52855d8d)
**Goal:** Richard can run OmniCowork locally as the dependable home for work
that survives agent sessions, failed attempts, human decisions, and harness
changes, then returns to accepted coding and non-coding results.

[//]: # (ob:5e2187c6)
This is the first product milestone. It is not a fan-out demo, chat wrapper, or
full hosted collaboration suite.

[//]: # (ob:4fd072ed)
### Required loop

[//]: # (ob:018aad57)
```text
Workspace → Work Item → Attempt → run tree → failure or Human Gate
        → Decision / new harness → resumed Attempt → typed Outcomes
```

[//]: # (ob:a8b55c8d)
- Local-first install and durable local state.
- Workspace binding, offline provisional creation, work-item backlog, and
  board/list views.
- Work Item lifecycle separate from run state; one item can be retried or
  executed through several sessions or harnesses.
- Launch through Omnigent; project harness-native parent/child trees, state,
  logs/transcript links, Stop/steer/retry.
- Explicit Human Gates and Decisions; waiting is neither run failure nor work
  completion.
- Structured handoff packets for new Attempts; never depend on transferring a
  provider's private session state.
- Workspace-scoped agent-team configuration: add/remove agents and select
  harness/model/host where Omnigent exposes them.
- Workspace-scoped capability composition: choose existing MCP servers,
  skills, plugins, policies, and deployment profiles through Omnigent-facing
  adapters. No new capability format or marketplace.
- Typed coding and non-coding Outcomes; enough history to understand what ran,
  what was accepted, and why work is complete.
- Clear offline/error states when Omnigent or a host is unavailable.

[//]: # (ob:c00dfb2d)
### Integration stance

[//]: # (ob:20e2bdf8)
Build the independent OmniCowork application against a pinned Omnigent `main`
commit with a thin adapter. Project CRUD
([omnigent#2765](https://github.com/omnigent-ai/omnigent/pull/2765)), session
membership, UI, and Project `config` are merged and form the Workspace runtime
anchor. Feature-detect optional settings UI and future memory/context.

[//]: # (ob:c3dccb20)
### Exit criteria

[//]: # (ob:3160ee6e)
- Richard runs real work locally for two weeks without needing a terminal
  to coordinate multi-agent work.
- At least ten genuine Work Items have run, been steered or retried where
  needed, and have traceable outcomes.
- At least one Work Item survives a failed Attempt, waits for a human Decision,
  resumes under a different Omnigent harness, and retains both histories.
- At least one completed Work Item has useful coding and non-coding Outcomes.
- Agents, MCP, skills, plugins, and policies can be added/removed at Workspace
  scope without editing application code.
- A failed run is visible, explainable, and retryable from the associated
  Work Item.

[//]: # (ob:1fae25c7)
## M2 — flagship application and distribution

[//]: # (ob:f241a585)
**Goal:** OmniCowork proves the Omnigent ecosystem to other users, not merely
to its author.

[//]: # (ob:15de3dfa)
- Refined onboarding, demo/quickstart, documentation, release packaging.
- Shareable Workspaces/runs and small-team collaboration where Omnigent's
  multiplayer surface is ready.
- Sharing, catalog, and distribution for Workspace Packs composed from
  existing Omnigent components. Local composition and JSON import/export
  already belong to M1.
- External integrations: import/link work from Plane/Linear and context from
  Notion, rather than replacing them.
- Make it a reference implementation for a third-party integrator: capability
  discovery, host changes, policy boundaries, failure states, and upgrades.
- Add another execution-provider adapter only after the Omnigent-backed
  Attempt contract is proven; provider count is not an M1 success metric.

[//]: # (ob:8a27a3d9)
## M3 — ecosystem depth

[//]: # (ob:555ebacc)
- Reusable Workspace Pack catalog/distribution, without owning a new plugin
  runtime.
- More external work-system adapters and outcome publishing.
- Team administration, permissions, notifications, reporting, and richer
  portfolio views only where demanded by actual M2 use.

[//]: # (ob:bb48b70a)
## Upstream dependency

[//]: # (ob:843f6e55)
Omnigent's global CI and runtime health are tracked upstream. They do not
block M1 unless a regression affects an API that the OmniCowork adapter
requires.

[//]: # (proofpress:meta:eyJhcnRpZmFjdF9pZCI6InBwX2FjMWE5Y2Y2ZDE3Yjg1MTMwZWM4MWE2OCIsInBvbGljeSI6InBvcnRhYmxlIiwicG9ydGFibGVfaGVhZCI6IjU3MWY0M2E0IiwicG9ydGFibGVfaGVhZF9ldmVudCI6InBwZV83YTRmNjAzODkxZjIwZjkwMWE0YWI0MjIiLCJwb3J0YWJsZV9saW5lYWdlX2lkIjoicHBsX2FmNjQxZTdiNmRkN2I2MDIwZTc1NDBmMiIsInByb29mcHJlc3MiOjF9)
[//]: # (proofpress:discovery:Verifiable revision history by Proofpress | https://github.com/chenmingtang830/proofpress)
[//]: # (proofpress:capsule:eNrtW9ty28h2_RUU52FmHFLEHaD8pHicOUr5orI9ycPIJTe6GyQiXBhcJDMuV52n8wGpfGG-JGt3N0DQoilZspM5GU-ppkgC6N69L2uvvTf8YcLqNksZby8yMTmerNcXjDtswdNQOFESB45nSx47LIwn00lSic2FyJayaXFvs2JuEB6nwksTJ4oWcZgEEY8k9307jUTCeOB5Lh7nrpChzzhjwrE5sz3B_Jh7TPIoDCKsK7KGV1ey3kyOP9CX9qJlS-yQs5a2muJDInP88C-yztKMJbm0anmVNVlVWivcX9UbK9lYZ3VVpetaNg2eWTN-yZaSDrXzc139m8Rxu5oWXLXtujmez5dZu-qSI14Vc76SZZGVy5aVy9iz5ztP1_LfuwyfL7pG1he8KhtZQhdt3cmP08lKMlJiEDmp7zF_on-5kFfqJihXXkTMT0PbixdO6trpwnaYzxLfdUmyqm7paBd5VkpI3lskv2Bp6DsySkIh8D8bOo0C6NjVxzHSXXC2brocB3ZJTl7Vopkc__5hYrb_MIGVq7qhT_qyFBcJVP77hFdCvp-8xQl6b8DGouLN_NXLk1-en5wdFWIy_SJXYW1bZ0nXwkIXCWuyhpTN6pIExTWYVaolu3ZV1STSZVbSqs0GVwpcKVlBttOiTScNHsRak-Oyy3MIylcwj9QHTPKKX5LEKbQDd8TtsEwr39MxXhZl9qS6rupLq66YKNgal81mTAglxZqcSV7jlx-svfe3mzUJQ9aEZ0w-Trebxp6TeHKRPGDT1y1ru-bYevSInsAGVgM3kyWX1n__9b8s13bDmR3NXPvRoyPycdHx1kqqrhSs3hxvxVuzmu3KZssk5W68I9tzR62KW1hu0YazgpVwtwJeYrFSWPK95MpwBxX1g3X3hay2qvLDagzcOAhELL6BqI8e_Vqx_PjRI-tVBrephcVZadVdOba12iPfqFUR21aGDRqrPaDcQLpOHPHwG0j8Bphm4a9dSSvN6qa11sbqRZYjdKpSHlmnLd1SVljXErKorCrFJ35AYj8VduTKXR2_0ogmIHN1ODRg8k9vPmBQ24mB9wre77HZu3fv6JHz8l-hwwZQjlD4239a9A0Hl4X6xldVBVO1kgG12ZolWZ61mWzUxXorHmHIjmwsToKAx_dUxMx6RuadactkZdPCc5RxRVer3KTNj99beXRezqztIZ5spcqRt3ak4rYt0sTdleoUH5Y1U1GEBYEJt9lo7xMHDIVs4iYijR-w7T92WS4stmSkDBVVS_L3dwV-eGddI7fCM9tVVlpMsHUr6yPrl0q57jU74K_cE5wnrr0j2dP3CE1eZ1glY7fp4tObD6jBc0JbylDeb7PZgC3AlQbkxIT_gCtpVVvtdWVdS3nZKJVUXWuVUorsgEs4KZNuwHeD6LmrMCbN2bJZZWuLgSJkXNtKeSFW0bn3NgC_80IKrg4oL3V9hwVx8A3k3KL3CK0Bh1dS4-PgbaA0mjwg21gVLtXWAd9yAiE9kbJvIDF8QaagcMKqyqSCT0BbUwXRcyAMv0Q81S1-qHhHaUEtP4XL5JI1B3whZm7EPLHYldhTEm_PLuS6Xd1m9889dCg_B4EEo-cP3J100zUKJLegeAamjpwMGK2W87HTTYdAqa7LQ3GSJH6cRPauNX9bYyXkBpJKlgJ8anOLYvY_cYj8-V4ayiB4yL69A__YWMu8SgAcT06VtwFJ2qyQFjbOCUFrpLoaqoJjdWaLTx387bRn-xOUU0SYLzju01xbXem5u7wI7TR0wiRmse-4Mk6DUKZu6BCRBTKrNU1BYpmCBAlX8st1lZWtqq9qtRMR8v4b8fG3VMkgbDajFcbVzWgRVTfds_BpqrS9QJgtZb2uM1NfNYlzDJvEdpT4tuMmqR0J313w2BaeE8Re4DPhhfid2dKPvMSNU-4lksXOwvXtkEWJR7akzK3qJG2tY2eBioN-mQxcPHzjBMe2f-y4_2DbxzblKKNx3CWd1AudwIavbH_98PWKK-V-uvZZsWZFbMvlkSPihUCJjRvUGqNyyHjm3asbs2y4kCx0oMI0cPtlRwWPWfZh9ct5-fvZy9enb05fvjh98SuU8fan3e8_gy3IloH5gj6XS_gIsvFoE1rhuTM7fX727Onzpy_enNCjs7NnJy_UYp-99PPRnvxgDp74CYfrsTS1g-Hg22qq1-dXKoLMpmmwYJ6XiNBORL_pqC4ymz6knEG-1KBE4XZerirACzGTga8cW1W9ZGX2H_TI1AKopdmyA_Jgi5NTRbWnVs66kq_U2kB9WZ-XRZe32YzpPNwfeKpRTLZdTYfHgkSMGtzaHNC89Bds4fuLiDNvUMK21DJKeEiFtGKt9dvpFBdqi52XKfDLWlXUkMB585wlVU98OxC_A6IK22WOK4AlXtyLOqqxBie5U93UR5yInBjm8RNncLxRKWXW_ArlEfxF2wuJBK5gmf_oWpU0sr6S1lybV__WtZy8BRBNCSihlA2bkv6HXc9LyLWn7DJHC-zAsR3f41yE_dFGlZg52oOqq1e__TLVUZiRFkhKcArtiIqKzYk6WJR5m-FZrbE8SyXfcKzfSDJ0C8eqq0IpSu31GHSOogL3UsAl1IIEUyGaV5P-tN_ja7uqq265wjrAfpJUt670hs9M7Fg6YRobkHx8pYsoSqPDGj05eAz5YBEShuw1pQ2VVIjGatnMQQzKBoXKulUWaqbW67Zaz5X95iTnZldVs4ZXa2m2m5GLDLGufP8YlZrAgwV4di-TinewVN7S7qaZNy9g5XxO8WNdg3OPCfn7NfxPxWixf_fBKzfYvcDdmd7beK58D2MR0j9_cmYpl6wbffLLLM9xxnXeIR3QByIccG1taUBcXm0UAgMVUgKEGwqdIddiaVrN1KTNkfUCRam8HosFcCwAF0CKgtWXsl3nEF8d5qUOiHmft7Xe4SO67iM_aR4jX6ld-x41IgZZD3u1JOc1IREMp4Tov2c9lEmh9nmCsqAGcqVEjuayriGLsnxD-i636iY0UzhGoNeV7AoZk-LlaA9vNhHJfeHHdggS6A9gM-pCjADsrk2FHsTd2AlkJMFJ7H7hUZ_BLPyQtgHURIkLfwk0yFfnJUFRnwQocsEKKrPkD24UBm9_2tPs7--YsWz4PF8jI8zpETCPl8RiMnh8IeslOVgCHg-xtqCjM9t52dP1Mz1gUBYtsqVCkqpELiYBh4O8wRdwB8oHVtFR8JDXmHKHDgNXODk7PZB9eMSFncokDNKBm406JiPj3aELYtZkiyTy_MBObRb1a44aIwNE37_ZgWiGTWVdZCXLyfGhPl5VVCSTosZEgpZUIXCC4EJtjFQFf8elDpGwRe4GUKShEcaRstRJS8HygNAKmWg3kkEKDRPqMaqopEorJsNpmD5RkDcl5JnehBt6uoecPhmoUsEgJhyk3XqIQiwCvEET0IPCtXF_gbKl3tpKNdclsEco05gL8k0JT3NEBlNfDLWqN0p2lamUfzVNxTMq-GjXQUcHMMBbuAmTQcqlI3uTj9pOI6b74G6R2dHnoNaBHwqu2i9qx1ED6QbN_fK-Dw3nmqlCCoStzDcIKM0_9bzpQFSFKKEk89LA8waSMuoVbSPg3i0eoJSaTOIRZe_XiCS52xFp5iqwVMItEFF9gh6T091k-2ND9lbRAyfZQAdNV6cET5kKULEZ9lKimm7L9IblVOzutmYak5xxWo2r1jYzD1ZQt5QUNEeawI0zutrln1-_fGFlBRX7c6IGtaIRLFfSIYLyCuvBTM8dJerT90AJYAQo4JB6UGOaBSjZasxRrn-WMyTHZ9Q-qDWZ0t2YQeAXlTEBUw4CeEXJJCmb0ykGhvKcXepaCRdT6FeBf7HO5WBFpR-VlWoxg_OAI_QCVvXxiDrQrsNce6oTsxlaGr6y6WtgRVwo6KnQ0rldG6ZbY10hmwPhu4hdvvA9316Eg7-OOoWj8P2Cpl8fqBIuIHkSOuEADaM-4CgW7tvSU9mAKJeGVtKZSaPaHFVNLNA4guL1Rviesyk19bXJukugnlUfWG8oaJhApqH9TQyuKfVoPq4AIksNhjUUn-RbKj4UvCLJSUXt6ecUJqt05aDTuQ5AxDzupYoIxTZvO8gJoAQAHbCZG0mWegsW8XigXaMO5tZmd-5H9g2E0E5jEYkoiRaDM2xblKPh9H0bjoq4bABspLvzUjWiiMd0JUh2o-JmWet6x2IpKipVNxCTsRSl6ZHb4LkxI8iTea_iBjK__Ujn2_MKA-XQT19gUK9DKOr86e_7X3jQ73OodxHMBUNs_hjvQigadL9XIb74rQSUcQgF3bf43MD7a43o77LX1xqu32GvL5lU31zuQcPlm8vdGG188Xj2Dif-klnnHUT8arO0z-2FQOWgvsVnffzT5z_jtgdv23rcodtGznLotpETHLptZNxDt43sdei2kR1u3PZ2ZJsPk-sVTWdUkQPiUc4oH4MoJkDJQidlg08jQvMYWYg47w5-18Rghs6c-k0RGOTCusLjhtUgua46BCuW4JlJvsMOPSnSvI1y2rysypn-OJRlmjhYqgwXW95pqu2mb2_3OYx6AkT0P37BROzAu3lmIvZKcjwBAgkoGhrNjcGeUfhQG2hHKWPeaRR-NJqhbSdG40nah-_Q_h3a__9D-93n0sNcdljtOP64f_B62xT6q4yaw0UihUhlIG2ZRL4NgskiaMwJXd9xUDvFbuwxVzpJFKFGc6PIEQusiouJZ4f880faM2x2YvztGTYPbxv_3Q-bY4d7Dk9tuXAePmwOvw-bD2o78AX06rPUFenXGjZ_OmG2hgEz3We62k1XX2XUxdNd3n46Nu3bnlQRFet2H2XQXVtFG87LgTe0NAbRY-aGGkiMc7nW01zdb8ZTI0Jx-wjaXyxEgKqZwx-_4gi6J1rUJpzqMfR1DeyU9VSNEP9Yg-jIc4PAltCF-9BB9Im26DB3pgmm-tL3vOAgf1G2_hXEbHcW_YuxvjVXfaKeNKqlYMgCRxkvT-cR_WyuuWUgLUIRuF6wiISdfpuBNA2LVD_JzO9UA1udhxqkxEN1S2zvxJoU8X8-tCbbGKXLnQn2zQm1-Zc1_e2zEqe7kmbQPdfjbTI9QlaPrkmAL5leP31PPANUZussmnv3TtI8VpNBinKKOpkp0k3K6D2tHLDIUg3qXJIFdG-8rRG8HQUHkEXAYqpRL1FbEIKR9xlPwzYlqckgHZF9dYJU1ipXMNUzJEsLWf_Y4GN2RaYxOt3nKd_n8Q-dx79Rkb8f8ns8uOM8Xp1JfblGSuvTydTM6DdmwN_0DiT_fuf0AfDPd1HwLqS4bU5PeQ5wZjrR7U4bYFwAmHE-s9ZZWY5LdT3XR-KuigJBvHe-3w_P6U2e8_Knh0_wf572YUcj_CKBrVGyTNULYGTPfsN3Otzeqa63aTLQdXK44S0nDeqmxXBemh6D9U_AceDGTMAXsFS1bjXAN7KlcGmwmV6ro9uwegHfm5t66n95wu-lQQqCH3Ih-J97wt9vWY23GrHTno8a0J-q1NKY-Z-mpn3eUYCh6UijAYXeOMxSNUIcvdliMHqY3lOkIMW3PSBl-2TrUUaMpIQxacYExngL4n1_meHP_DID80JwWdsXiyT9_jLD95cZ_hgvMyhcEJRetYMPTYtZz5l7PqAH7Sxt1Sm3DjJL1FSapOqLP9JRTa9hZo0OrPLxQMFxESl7KMRL6qM0HWgdCsmC8gf__oLF9xcs_rwvWLz9-D_ECxFB)
