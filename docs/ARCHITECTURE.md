[//]: # (ob:51b313cf)
# OmniCowork architecture

[//]: # (ob:2ce32b45)
## Principle

[//]: # (ob:bea7f072)
OmniCowork is a thin, durable work layer across executions. It owns work state;
Omnigent owns the primary execution substrate, and each harness owns its
internal fan-out. The integration is an adapter boundary, not a fork or
embedded runtime.

[//]: # (ob:f0689038)
```text
OmniCowork UI / API
  Natural-language intake · Board/List · approval inbox · Outcomes
              │
              ▼
   SQLite work state + handoff compiler + reconciliation loop
              │
              ▼
  Omnigent execution-provider adapter
  Projects · sessions · run trees · hosts · capabilities
              │
              ▼
           Omnigent
  Codex/Claude/other harnesses · MCP · skills/plugins · deployment

  Accepted Markdown/static-HTML Outcomes ──▶ Proofpress ledger + verifier
```

[//]: # (ob:a4fcfbf2)
## Data ownership

[//]: # (ob:f5fff060)
OmniCowork stores:

[//]: # (ob:937346c8)
- Workspace extension data, Work Items, planning state, definitions of done,
  Decisions/Human Gates, immutable Attempt snapshots, provider-run links,
  typed Outcomes, their Proofpress ledger/verification references, and Pack
  manifests.

[//]: # (ob:fc85c058)
Omnigent remains canonical for:

[//]: # (ob:27d4ccf7)
- Project identity, name, session membership, and runtime config;
- sessions/runs and their transcript/status;
- agent/harness/host configuration;
- installed or available MCP servers, skills, plugins, policies, and
  deployment capabilities.

[//]: # (ob:03bc001c)
An OmniCowork Workspace is an Omnigent Project plus local extension data.
`omnigent_project_id` is nullable only while an offline-created Workspace is
unbound or binding has failed. The adapter feature-detects Project and config
support and reports its tested Omnigent commit.

[//]: # (ob:ed0201cf)
## Execution model

[//]: # (ob:62e73146)
1. A user creates a Work Item in a Workspace.
2. OmniCowork resolves the team, capabilities, objective, definition of done,
   accepted Decisions, earlier-attempt summary, and existing Outcomes into a
   structured handoff packet.
3. Starting work records an immutable Execution Attempt before dispatch.
4. The Omnigent adapter selects a harness and creates or attaches to a session
   inside the bound Project.
5. A harness may fan out internally; OmniCowork projects the resulting session
   tree instead of orchestrating the children itself.
6. Events update execution state only; they do not silently redefine the work
   item's intended outcome or priority.
7. A blocking question creates a Human Gate. Resolving it appends a Decision
   and can launch a new Attempt with an updated handoff packet.
8. A user or agent attaches typed Outcomes. For eligible Markdown/static-HTML
   artifacts, OmniCowork can link the Proofpress ledger version, claims, and
   verification result as evidence of acceptance. Retry or harness replacement
   creates another Attempt while preserving history.

[//]: # (ob:c23eec63)
## Local process and recovery model

[//]: # (ob:875c2cfa)
`npm run start:local` supervises the local product boundary. It verifies the
production build and SQLite native binding, reuses or starts Omnigent, ensures
an execution host is online, and then starts the loopback-only OmniCowork API
and web app. The launcher derives the API origin allowlist from the configured
web URL and terminates only the child services it started.

[//]: # (ob:1c03dcf0)
The API stores intent before provider dispatch. A background reconciliation
loop re-inspects every running or waiting Attempt after launch and after
restart. The Omnigent adapter projects session status, child sessions,
transcript items, elicitations, and final assistant results into the durable
Attempt, Run Tree, Human Gate, and typed Outcome records. WebSocket events keep
the UI current; periodic provider health checks distinguish saved work from
temporarily unavailable execution.

[//]: # (ob:3a36d448)
Execution engines are replaceable at the Attempt boundary, not by transferring
private model state. M1 proves this by changing the Omnigent harness between
attempts; future direct provider adapters may implement the same contract.

[//]: # (ob:261527d1)
## Capability composition

[//]: # (ob:f2249779)
Workspace Packs contain stable references and user choices, such as agent role,
MCP server ID, skill/plugin ID, policy ID, and deployment profile. They never
copy or execute plugin code themselves. Validation and installation remain
Omnigent's responsibility. Host, working directory, harness, model, and
worktree defaults use Omnigent Project `config` rather than parallel Workspace
fields.

[//]: # (ob:7701bfef)
## Evidence and ledgers

[//]: # (ob:18c03f60)
- Git is canonical for source and file history.
- Proofpress records accepted Markdown/static-HTML decision history, actors,
  claims, and reasons; it never records source code. Its ledger format, local
  artifacts, and verifier are an independent evidence layer, not a cloud-only
  OmniCowork feature.
- Omnigent is canonical for execution sessions and transcripts.
- OmniCowork links Git, Proofpress, and execution records to the Work Item,
  Attempt, Decision, and Outcome that give them product meaning. A transcript
  can be execution evidence; a verified artifact ledger is the provenance of
  an accepted eligible deliverable.

[//]: # (ob:10bf6dcb)
## Upstream strategy

[//]: # (ob:c819e64e)
Release OmniCowork independently while keeping the adapter small. Target a
pinned Omnigent `main` commit containing Project CRUD, session membership, UI,
and Project `config`; feature-detect optional follow-ups. Contribute only
provider-generic runtime primitives upstream. Work Items, Decisions, Attempts,
Outcomes, and work-management UX remain in OmniCowork.

[//]: # (proofpress:meta:eyJhcnRpZmFjdF9pZCI6InBwX2UzN2EyNmFkM2RmMzlmMmFkZmQwMDNkZCIsInBvbGljeSI6InBvcnRhYmxlIiwicG9ydGFibGVfaGVhZCI6ImQ3OWNiNzk1IiwicG9ydGFibGVfaGVhZF9ldmVudCI6InBwZV9jMzUyMDBmZTRmY2RiYzQ5MWU4MDFiNTAiLCJwb3J0YWJsZV9saW5lYWdlX2lkIjoicHBsXzcxMjQxY2I2MDMxNjk0MjlkMWUxYjQ2ZCIsInByb29mcHJlc3MiOjF9)
[//]: # (proofpress:discovery:Verifiable revision history by Proofpress | https://github.com/chenmingtang830/proofpress)
[//]: # (proofpress:capsule:eNrtXdluHEl2_ZUE-8E2uqqY-0I-0VJ7WkC3R1ZL0waaAhkZCyvNrMyaXEjRggDD3zCYT7Ff_ORPmS_xvbHkwlpYJCWhLWSj0V2VlRnLjRvnnntPVPHjEamaTBDaXGTs6ORovb7gXkTckDCPCS8RLmGC2bbH2NHsKC3Z3QXLrnjdwL31krhBeMJjmvKQEEJdO_RsLkQYOp7ncS8NSBLFvkuT0PdiPwmimMeJGwjB3NhmEeGBSBxol2U1LW94dXd08hHfNBcNuYIectJgVzN4kfIcLvyJV5nISJpzq-I3WZ2VhbWE-8vqzkrvrNdVWYp1xesanlkTek2uOE5qdLkq_43DdNsKG1w2zbo-OT6-ypplmy5ouTqmS16ssuKqIcVV7NnHo6cr_uc2g9cXbc2rC1oWNS_AFk3V8k-zoyUnaEQWJTSNkuBIXbngN_ImMC6_oF7g2rbgvqAspX7i8Nh20sDGkZVVg1O7yLOCw8jNiuQXkeP6Dk1D23PCxHcT5nAn9UOmpqNHd0HJum5zmLCL46Rlxeqjk98-HunuPx7BKpdVja_Ux5xdpGDy345oyfiHo_cwA-MNOIuS1sdnb178-OrtDy_evnvzw2KFHT7GX0jTVFnaNrBMFympsxotTqoCRwufwdpyeVvbLMsKx3WdFdhqfQefrOCTgqxwAdX4Zkc1PAhtHZ0UbZ7DaOkS1oirWaZ5Sa_h3sBJPcejAm6H5Wn4B5zLH1dF9qK8Latri1R0mTXgAW3F4R7dI2GMK3OCW_FbuPKdtfuh5m6Nw8LFBUc5-jTru3cp99zUD0bdv66ygmbrfH-H31nD-_b0kXISCTtyH9_HYEpZbRGrWWbFzGJtJbeUvJ6TO15ZuBulAa7AdxbWq8Yq-zGtSUVGAxJ2GCe2Fz9-QJeXl3j7eTEY2btX1rF19vrVeWFZv8KFGnYyr63__W_5DsbCV_LdP5ak6geFPjIaFIEtJlIxttJL0hCrvC14VS-z9QPLsXHznjURgGpgBvuJvQ2mj2jG65M95k68yPNDGj-xr7l1eduZ9XKm3l1kaFZ4hzfVx3VDmrYG7MvKKmvuZlbDycqqB46ZA-yOLUDjgNpB_AwLoLMBsK9IVtQWJUVZZJTkliirfeZwI-ZTKqInm0PDSn1ctdAvKRjsC55VVlORoqZVtm60PU7Pi7lFcJTHGsb22MP2UmrbDn3isM6KIQB1-8BakTtrSW64dVlqi12YkJaxSwuRkewxFme2C4Maw-MPHziVKG2tYBflD2yLzbv37IvQ5ZHn-OFT-3MW1pmFwdaiFUc6AKjVwYCVFfqttM3ivHAXQ6vtWR03dAJwHGc0rhdkTdIsB4e3gAmsyzrDQT5gjp0P7UML1_WTKEqe2XvvFa-B7MCWgbZg7wCEaIokeMULBE90amXFZZnBhZm1x0ccOxUho-lodO_WdVNJEIBt0fCruwfMsu3-PRahsZPw0OdP7_Mtqa540wUt6xJh5FLO_JrzNe5pizCybsAK9Yrk-cJ6WVpF2YDZ7hvj_cywpiMIhAgOF8r9sEv5iaE__MJmPvdt1yF-SiI_dWhsx34Q-Ehfyka2qYmdpYkdLAKn1-syKxrJUyvZE-5c8w4pzXtkhHlG7wYtDFnioBHJP59IIOtSNBcCloNXgPaap9apc-IjoWN2xLmbxIETeCTk1A38MGRBYsdh4ERh6jvM9QM_ojGwf-FAFExcYPl2EiAIIWpKvqlW68QJgbThlSPXdsO5Hc3d8K0TnNj-ieN-b9snNsZPbXEMdCz0be7H4Cn91Y-fmaRKD1QccknqJSI3E0kKkYyxFPFBtjGgldo5H0kQddvCD0WUprYd88i0PeCMpu0HuaBujgdg88SDRYhi09yAHm7S30fTvlsIiXjHeVFWV6TI_p0gKp32-0zewQ2iL6y3sM_Aj_hVJe-UPRbdzkvLtmCkupudF7j1CAb3a6usLL5KOXqJBUG4yVZ8sQWg9KSpSDhJCOaZrpn0gILqST-XWjL56o9tA2Dc3zOAW2xk-M_f_vKfG5f--j_9pc5i2hb4iaEe2LwkFkA6uOptWdaNfEFNXMjUBxIV4PVj-x8MAS9qBqPa_PnFa_xffZ3lOdC-vL3K1KBqwM-0_HDM-Dov71Y4Qri6avMGfBN95rwAQ2-h4WateAK5fiQc0u-lATPv_f0Qsm32UEiT1CdA-WS8UOvf8-9Np99NqXWLaRzZCaCdCIltWhywbN3ic4hzDtiACz1D03e7BSPCNQTjUnmZeYsxC10MyF6RCUiT68UWKqPHHnDhxl6UUAjbnTV6Lj6wxuPotWk-SZzUDeNUFSkUYPWMuzPNM0j0Mbo6kheRXbUKNeRNMMwG4jRgAuADuSFZLvEKfRWoDAaEmfbYmaVddtbtDmlFNPbAc4c7SfagscbSDBruFQRcu7ZKYE348G-GZH_nRmHw_u-31IvMHXOSda-P1xDMj_GRf0D8W3GgJmzPGkKmEKUBjSMv6Tx6kD9oIz8nJUDDAeDDTsJ1OS_ksmQ9Yht8XmYMEOF2yeEuWLwlaawUGBc-BxNpi24ZZhbETZKD7wIEtJqozVPw2tFMN7CbsDRMXYhQbhewBjlJjwcHZRkmCtppnEQhswM3MY0OEg_d6LNSCcCPMr-BZ5BGdrf9Xa23Nvio3Ojo97Tn8T0Dhwa9saXNINC3m4YAnYPGS4yV3V5VZNBsLWjCX_Qfwga2YBC3BdDJLGfdBjwdD1vWAeWoYQoI27CS4PYyLGCsga2IeNB0E5PmgL6ChfUDMl1Y9TWDkcobeuRCuINtkt-d4gd3FlNcus5yeCbHqcNmAh6q3A06U_QD2gajIT8oMNgb4AMjGMiErkOzUscqJkpYNPfCBCveVHeDVSxgKP3IsLK4WjfgxDAW2TXWRwEwtPObivFeTOVOFKcsityepfUZY--lj0n-zF73gII6whbMZR1e9_mgbvs5qV3d0qVFak0oqhI263nRo6b16qXGTR3o5QWVa8iX2OIANQFLBFhSeu8d2PoGgz4t13eStkmzc42_FoZ_tPEKtgXsloX1J5JnTBFBbFZDurqgQpEiaDhUcAxYqDX4cKZsugdHOItSVzgBd_xuhQZ5a79CB-ahulk3DniaEmgkCk2zg9RUN_ucVLMFSg8vK7g8oqbyP2r_t4UKGJaBVev1GyDjwpJBCKh6wTC8MTYg1udFtoKWccGUcSGqw26rURORoQ1Y7yn0i6vJWgx1wLfmElrB6Lew8bhVL8sWgCSFTaN1jk0kf_8JrbVFUuAMmrgnKEh5AnrbvL5dgFD6ipQF9AdvMgokgf2OtAm5qZ4mTRxat4dVyUQmu39uxX2zqY06-aOqyZvtbVbWHlOOPaC9R9VRDzDd4yqSBwzQI17IfD9-aomzv5UXgKEI6RUiPORXlEu0Jyo6n-nA1uXQVrHPRZ5SYzzAflFkO6ng9yrIN8AbIRxJDATGfgUL81AZefsje2qETkxtT9zTWB7b89z6Q9Yglx0lQFZdtpVuBINdxxEwSxjJyru84LEFzF2WBhCkOclWO6Hj_vM7YGHfbYMtv--2wU7ed9tgg-67bbDv9t022E2jNdzh2vuaGnjqzqYGPrXznsHSbnT3frDcH49ul1itPZOkQJBiDpQVXS2FaIdHCoCq6hAzSBJOLU2UR-VE3OLjCh1mz-CgtCrhcQFZWFsh2Vu2K2ABjFN5GgIvmB5UBFJ0DlAf-j8Gj5-rlx2bnlm3kMvqFLWnNJo21MgjZfKgM2VSAM2sFliRPbhCjuUeO6KEx0nMIvgP8CuR-l5fIf9lDeMXd3KiczXRDtxnBvfmBvdgigUrhTCTv8I0QM2TGzTQSLAYFNj7cvKwzP5xCtVTqJ5C9RSqnxSqD9cC72th3qxv9yT-tF32ekgD_CxCnycCGgCucM91kyC0I_g_cRPIpBPbYW7kCEcksSO8FG4KXTf2BaM2gzzZJsRO-SGT2yL6OfGJE20T_SLObWaTSfTb1ZxPktRPkjihjHwG0U9Tiq6AVo-FP0U8TvsyjfoIUQ78aIXxuK-91W2q9o8Ox4QuO0IiH8ua-rzA8l9V4HZWHOlg0dAaaYbnxSNEw4TZaZpEAY0F_zKi4UvDwfCNDgAjDfERgt2vPeP73tAdGQYA8KrD2-mWrFuh-boqEYaroQrZkT0U_AaKJFj1AT3ymRrkC6yeHL_IScv4cSklh8Nkyb48-U3ojwGPhJ8CWlMS7NMf-6owXOGFPP-MhbzZwBVRCyNFgRxfOtBM5ReSPcAmFBYrCy5lyM5hj3-UPPoPikdnq1WrqsyGxdQFWdfLssG2tfvM0TeUXIlN4bxY5-i_LwUzcuMUj66ElCX7FExTKUWS0kjtFmt8M7MjIEUCtNEpCc7PpERKuJR64v83EXTPorAwZsInMQt6qx0uSSr8vp9N4gBrpRvec2Agb9vFS2io0y9RbVKqDjYOiIj0Z67TzlHn50VbyKCBRjP6JUxM5s2cjYU4Ac9DBJ8z3kgQNINVeTOux3lRt2skXWrdOb6UocxSdeKBKFeuVlnztfVPP4y5a9OA2NT_GvonSp2zkSPNrDJFo2U3I7wZwQ0QDcrXaK6XfbWCkyrPAE6MaFe3q5WM9JI-fACnxKXrTuEARygtIlsDntFK6sW6AIlf-eCNklp_aZAPwrMjHRT8poe33sRdusYBSrjFMjBCQ5dKcUVfuX92R8u-9aCiI91lh6ZrgEEOHHZoplQyRWyMwynN9axrEGV9gY6ORSTNmFBuHazK2gTusb477E1qvAgi4Da4HGWFo0KOZuRQKR9XvECH5rlQ-utY-h0QPFWcOUz31QfHcM4H6b4RTl9ScxybVIKwz95d-zi1sN5Ij5QHE2BZIPsqcH0731IeJ-V4CFSkLVATlUqxWWxZ90K5Tc5xixfF3YbB9VTL363qKODhaFCSLjv-YooCK810-kkUiuecDVXqoUL9sDrNmB35AhDD87t4OahsbJQ1Hl-rgAVN71TUErzCUyPnBazTDa690gylHyysnx3JCCQuYKHzTpUdjWt128ZYJeXNLeewOHq_16eWaHETw56rZIS4R0_VNui0TdlqTVTUhfHRfVj7JVV8D7Kv1AeOQoU7qfj7VXzrR6A2MwkG6BhqpUt0NO0WM-VUmq3gfRK1utNYYJhNLnGpYvOlBVCmzyoVeGIGyVLeR7JzuInnrN53liAIqON5DgFuY9ZyUDobxOSD62C6ZSdyQgrphmMnXbQflMY66vmMOlcf2kx0_ZlU1wwyGUk1Mzr_8e3PP3UCgWkFbC2lexmZleCkWS0ntTxFBEOSXtJ1oMeDziHH0K3IxsgH4cJkk5ILdyy47hrQgUyd8GmAA_P-zFI5PpPUCQGzDuQ7fquBWB1YuwIWIt23O-yw4gQToj2Y-oXOkwSpb_Mg5Q519pwneQNkgtQjBQg4K8eQpoKqChJ4tsQg673jJfpECjAjuKMYMlJ9NkURUwNA2IrZRy_evHu5Pcl59wq8g_QEpdtyp_c4s1WucbXl6ud5eTtv1wAaLxCh8YiF4gsYQXTuCAPjVUYHxy8zGFyGYcQceVmMMtoBYTSFFRjaON2U2hHQA8BLCXjv_lVDE1Lb3rKHn2h53NmVb-GAyu9YqvrsUtATFIpdrW6X7Pdo8Z3uecb02cwBnqtu5Qhu5NfdMbYpKBwWnCGMkqsKNsqhyn7X6RuNrwO06dYEM4SNAVAT6LvDrIcK--OJIshzY9deqr1dQu7B8-wqk6RUb5FOoJa01QS3xQPi_WbPL2U2oqw8ANW--05VloRJJZxtViPJ7-PYIHRZoipXfbTtxit5MMAlJM_bjwX8TK65WdKtz2FlO6vqZg7ehAnlcLUpnkivgH7lZXEl88dthwNUdaIj-P34DfTWj1PuqRv5AeMkiVM_JcRLPVewSP5mQ7-wQ-ft9XcpLWi_3aaW9Kq80XseVuUnfHoqPh1-IqOT8noBz_-0XZ_7KuqkoG5CAp-HSZA6aeAI33Zi2H3M9n0XmLXL0xj4tR1EnPpR4NgE2kXGHQWpHUvWtWNKY00yemvbJ653YodbNMkQkgFXcH_SJCdN8jNqktQJopREzHeFPWmS35ImiQ2d7U3Iu5L23_7yH_jvX_9rCwn8vqOA34TMmXiAzy7jNrXJNyFzKnVvY92Od_DmXhfFxiZpdJJGJ2n0S0ujvs9JGLAgDsJJGp2k0Uka_erS6D-hImDKO9u4kBqPzpTA8QerKEcI4XdHkUznYrOhgiFbuxeAcfVRS-vKE7DaasvJes2k3k7q7aTeTurtPS9JBJAPRhLYmc43pd4CrekgVOBX0Rv9ax7Y3ACIRxqELMMX22vosmhjKiE0L1s2V5KfNQRzzSa_kHgMqzAbWNbQJNPYTlVZpupbheVDVWUIhf3o5IqAndIhNTCGOgXzbCoAeiUyU8Dq9IBSyAUpeu_o4ihsOBiPrJtNqvakak-q9ldRtanrcU5Db9TUTzJpB7tSk-ugLfHnzA_6OdUDHt_zRbs4CqhLBflsI7os1itZZK0xSzyRYeES6MwaCW6ts9zcdCBx0FDPxb7fFIWwyaiwP9s4MfU8e_1KFx1V-tRlqR0P7dJVzJ6AxF3JL1Yf9p37QwT8X5blrZaW120zl_ItFudxLmtMTupG1eVQvwU-pUhXXpZr3L8bmr4AmFns8rh7ptAjeAVwJHf0eGF2WHSxy3m2N67Ec50jIi5rN5AREmeBNjVVJPwpsAwJKEG0zFV9Qn_9HPPouRlWV35e7HKRvaPRctFcrfXcLLH0BPx1VWl7A8pNOR98qXy8Djt0eqn7jH9Mp4BVHmwBZWWZ8hn2r81c966nJXnRSBImdxMEJMk-5CE3GITOWvT-yXSSBz7ZYIK64R190vQoDX_3Xxy4t8pqVv0Sjyx5z3ZDBb9TR7-qgj9h8beKxYcfQtn7vWPn03YJ_-scW_BFGMfAeZxQJJCKEicioR85TABTSgIfGBLj3A_SgEaeF3DO_Mj2eMhj3KK-fcjkNg4wOCf4Y8rBlgMM3Z8kmQ4wTAcYPt8BBjt149j1fNd14qcfYPhnzLpIPs8hXrQYwWHQeFbO_BDz8U_AJeQvJK8RTGCKWZGWH554jOGXf_kJf-zudt9pBri0hbJNZxymMw7TGYfpjMN0xmE64zCdcZjOOExnHKYzDtMZh23RI_YCEngp7Ba_-0GKQb2mh7mnFVxMZLdFmArfiZjXgemgBmOyj2cUUTBn0-y0Vj9kr29Bk6ct_uw-jlmnFAVBAOzLoRVva4UGsuu6gxHAPQgpFdJ4WPt-d0kOkOFfn8DQNjMMojDPq5GqqqsUWIduJJMpKRnxFDeEQq6udAtELzMAjrWa-7Va9bUmCQiahHBU86Gtd29-UiPh1SorFMBh3x149JVQ2IpyqHv_BETs-iIhfuQGgehEyb4kZX5j_Rk1pXvJ23khC-4Q4wEI1xIwuXQx8ApJrmGFbkkmEdE4varbGuCAJuUF_GF0OcEdYaEDZEMaFd2b3fsTDTP99zckJZTgiKEQOZuqN2sSDTgKTklqVBGIZL61PFAhoyBaX9cdzotOv34Dfv4WIH82wErtR0PEMgFxYf3K019KBDyLK8hHORaGB61Dik7bCuu5p6hlZCXLaG952I85AKj8K2T18HtzVk1uuBIupU9BYzC2siJVBk4z-Asigz8atdtZptNS02mp6bTUdFpqOi01nZaaTktNp6W-2Gmp95_-D8pW0E8)
