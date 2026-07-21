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
  Workspaces · Work Items · Decisions · Attempts · Outcomes
              │
              ▼
   Work state + handoff compiler
              │
              ▼
  Omnigent execution-provider adapter
  Projects · sessions · run trees · hosts · capabilities
              │
              ▼
           Omnigent
  Codex/Claude/other harnesses · MCP · skills/plugins · deployment
```

[//]: # (ob:a4fcfbf2)
## Data ownership

[//]: # (ob:f5fff060)
OmniCowork stores:

[//]: # (ob:937346c8)
- Workspace extension data, Work Items, planning state, definitions of done,
  Decisions/Human Gates, immutable Attempt snapshots, provider-run links,
  typed Outcomes, and Pack manifests.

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
8. A user or agent attaches typed Outcomes. Retry or harness replacement
   creates another Attempt while preserving history.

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
  claims, and reasons; it never records source code.
- Omnigent is canonical for execution sessions and transcripts.
- OmniCowork links those records to the Work Item, Attempt, Decision, and
  Outcome that give them product meaning.

[//]: # (ob:10bf6dcb)
## Upstream strategy

[//]: # (ob:c819e64e)
Release OmniCowork independently while keeping the adapter small. Target a
pinned Omnigent `main` commit containing Project CRUD, session membership, UI,
and Project `config`; feature-detect optional follow-ups. Contribute only
provider-generic runtime primitives upstream. Work Items, Decisions, Attempts,
Outcomes, and work-management UX remain in OmniCowork.

[//]: # (proofpress:meta:eyJhcnRpZmFjdF9pZCI6InBwX2UzN2EyNmFkM2RmMzlmMmFkZmQwMDNkZCIsInBvbGljeSI6InBvcnRhYmxlIiwicG9ydGFibGVfaGVhZCI6Ijk3ZWUwZDBhIiwicG9ydGFibGVfaGVhZF9ldmVudCI6InBwZV80ZmNmMDdjYWU4OThkNzg5OGFkY2ZiNDMiLCJwb3J0YWJsZV9saW5lYWdlX2lkIjoicHBsXzcxMjQxY2I2MDMxNjk0MjlkMWUxYjQ2ZCIsInByb29mcHJlc3MiOjF9)
[//]: # (proofpress:discovery:Verifiable revision history by Proofpress | https://github.com/chenmingtang830/proofpress)
[//]: # (proofpress:capsule:eNrtW9mOHDl2_RUi-8E2JpfYl6onudSYFuDGCBppxkCXkMUgGZV0RTJyYqlSWtCLv8Hwr_jFT_4Uf4nvJRlbLVmZVd2DsSE9SJmRjEvyLuce3kt9ndGqkTllzVry2dlst1sLP6ZeRLnPcz_NPcpz7jg-57P5LCv5fs3ltagbGFtvqBdGZx4Xue8HOffSnAV-kMRpQtMkjJKUp0HA4SfKojBkQcIjSiM_irxcJDzL8oRSEYJcLmtW3opqPzv7il-adUOvYYaCNjjVHD5kooAHfxKVzCXNCkEqcStrWSqygfFltSfZnryvyjLfVaKu4Z0dZTf0WuCmJo-r8l8EbLetUOCmaXb12Wp1LZtNmy1ZuV2xjVBbqa4bqq4T31lN3q7EX1oJn9dtLao1K1UtFOiiqVrxbT7bCIpKTGMhHO7QmXmyFrd6EChXrIOc5U7MqEjShMfwF-UszwIfV1ZWDW5tXUglYOWdRYp17HqBy7LI8d0oDbyUu8LNgoib7djVrRnd1W0BG_ZwnayseD07--XrzE7_dQZWLqsaP5mfBV9noPJfZqzk4svsM-yg8waYmJesXr35cPHTu48_Xnz89OHH5RYnPMVfaNNUMmsbMNM6o7WsUeO0Urha-A1sK_SwttmUFa7rRiqUWu_hly38ougWDWjWN5_V8CLImp2ptihgtWwDNhJml1lRshsYG7qZ7_osh-FgnkZ8wb38YavkRXlXVjeEVmwjG_CAthIwxs5IORdGneBW4g6e_ECefqnZ73BZaFxwlNm3-TC9x4TvZUE4mf59JRWTu-LwhD-Q8bgDc2SCxuBE3ulzjLYka0JJs5FqTnhb6ZDSzwu6FxXBaNQKuAbfWZJ3DSmHNe1oRScLyh0IdsdPTl_Q1dUVDr9Uo5V9ekdW5M37d5eKkD_DgxoiWdTkv_9Tf4O1iK3-9o8lrYZFoY9MFkUx1LJ8qqW3tKGkvFOiqjdy94w5Hgw-YJM8zHNQg_PC2UbbRzQT9dkBdad-7AcRS14414Jc3fVqvZqbb2uJaoVvOKhe1Q1t2hqwT5aVbPZz0gi6JfXIMQuA3akGWBIyJ0xeoQF0NgD2LZWqJoyqUklGC5KX1SF1eDEPGMvjF6vDwkq9qlqYlyoOcSFkRZqKqppVctdYfZxfqgWhuMqVhbED-nD8jDmOy164rDdqDEB9HJAt3ZMNvRXkqrQaW3cpTfIrgshIDyhLcMeDRU3h8ccvgmmUJluIouKZsHg4-kBcRJ6IfTeIXjqfuyRvCCZbwiqBdABQq4cBIpX9qnWzvFTecqy1A9bxIjcEx3En67qgO5rJAhyeABPYlbXERT6jjidfOoQWnhekcZy-cvbBK94D2YGQAVkQOwAhliLlohIKwROd2mhxU0p4MCcHfMR1sjziLJus7tOubioNAhAWjbjeP6OWx8Yf0AhL3FREgXj5nB9pdS2aPmmRK4SRK73zGyF2GNOEcrprQAv1lhbFkrwtiSobUNt9ZXyed6xpBokQwWFt3A-n1L909EesHR6IwPFcGmQ0DjKXJU4ShGGA9KVstExL7IgldmAEwW52pVSN5qmVngkjt_uGlOYzMsJCsv1IwpgljoRo_vlCAlmXebPOwRyiArS3PLXO3LMACR13gMt6wObd0KeRYF4YRBEPUyeJQjeOssDlXhAGMUuY5-QuZMHUixPhpCGCEKKm5pvGWmduBKQNn8w8x4sWTrzwoo9ueOYEZ673O8c5czB_Wo1jouNR4IggAU8Znn79lUmq9kDDITe03iBy8zzNIJNxniE-aBkjWmmd80SCaGXnQZTHWeY4iYg72SPO2Ml-lgtacSIEnac-GCFOOnEjeviQ_p5M--4gJeKIS1VW11TJf6WISudDnOkRokP0JfkIcQZ-JK4rPVLPqPrIy8pWcVrt55cKQ49icr8hZUXENhPoJQSScCO3YvkIQNlNszwVNKV5FLlet-kRBbWbfi215PrTH9oGwHgYM4JbFDL-8z___m8PHv3Hfw2Peo1ZXeAvHfVA8ZpYAOkQZrZNWTf6A-vygjQ_aFSAz6fOP1oCPrQMxsj8-eI9_lPfyKIA2le019Isqgb8zMovKy52Rbnf4grh6bYtGvBN9JlLBYp-hIZ3thKplzhx7tIhlkbMfPD3Y8h2F0MRS7OAAuXT-cLYf-DfD53-aUptJWZJ7KSAdnlEnU7iiGVbia8hzgVgAxp6jqrvowUzwg0k49J4WfcVcxa6GJA9JXM4JtfLR6iMXXsoci_x45RB2u61MXDxkTZOo9ed-DR1My9KsizsVTNi3L1qXkGiV-jqSF5yed0a1NCDYJkN5GnABMAHektlofEKfRWoDCaEufXYObEuO--jQ2sRlT3y3HEk6Rks1hDLoGFsTsG1a1ICa8KXf-lI9g9eHIWf__6RelE3YkFl_3m1g2S-wlf-AfFvK4Ca8AM2hJNCnIUsif209-jR-cEq-TVHAlQcAD5EEtrlUmmzyAGxO3zeSA6IcLcRMAqMt6ENyYBx4XuwkVb1ZpgTyJu0AN8FCGgtUVtk4LWTnT7AbsqzKPMgQ3l9whqdSQY8OOqU0WVBJ0vSOOJO6KWd0NHBwwp91VEC8KMsbuEdpJH9sL-rbWiDj-pAR79nA48fGDgI9Kea7haBvt00FOgcCC8xV_axashgF1ogIlgOP0IAE1jEnQI6KQveB-D5dNm6DqhXDVtA2AZLgtvrtIC5BkIR8aDpN6bVAXOFS_IjMl2w-o7DSvWAAbkQ7iBMiv05_rAn3HDpWhbwToFbh2ACHmrcDSYz9ANkg9KQHyhM9h3wgRI6yISpo85SK5MTNSx2Y2GDlWiq_ciKCpYyrAwri9tdA04Ma9FTY30UAMM6f1cxPoipwo2TjMexN7C04cQ4eOkph78u1n2goG7u5NzjPV4P50Er-zVHu7plG0JrSyiqEoL1Ug2oSd69tbhpE71-YM4a-iNKHKEmYEkOmtTeuwdd32LSZ-Vur2mbVruw-Esw_aOOtxAWEC1L8idaSG6IIIq1kG4emFRkCBouFRwDDLUDH5ZGpwdwRPA483I3FG7QW2h0bh0sdOQ51Ir1klBkGQUhcdSJHR1NrdjXHDVboPTwsYLHE2qq_zLx3yqTMEgHq-T9ByDjOdFJCKi64pjeOB8R60sltyAZDWaUC1kdoq3GnohObcB6z2FetCZvMdUB31poaAWl30HgCVJvyhaAJIOgsX2Oh0j--Rtq65GWguAg4l5DQbcnYLaHzx9vQJj-im4L2B8-SAYkgf8N9SZ0UL2sNXFs3R6sInOpp39txf2hqAd18pOqyQ_lPaysnVKOPULeSXXUI1R3WkXyiAX61I94ECQvLXEOQ4UCDEVIrxDh4XzFhEZ7arLzG5vY-jM0UYdc5CU1xiP0F8eOm-XiXgX5FngjpCONgcDYr8Ewz5WRH3_lQI3QTZjj5_d6LKfOvCC_lw1y2ckBiNRlW1khmOx6joCnhElb-SkvOLWA-ZSmAQRZQeX2Sei4__4TsHBo2CjkDw0bRfKhYaMAPTRsFHeHho2iaWLDJ1z7kKiRpz4pauRTT44ZmfbBdJ9H5v46u9tgtfaNJgU5VQugrOhqGWQ7vFIAVNWmmNEh4ZxYojwpJ2KITyt0eHoGB2VVCa_ncAprKyR7m3YLLIALpm9D4INuBpOBDJ0D1If5V-DxC_OxZ9NzcgdnWXtEHSiNpQ018kh9eLAnZaqAZlZLrMgeXSE_cOfBVsj_uIP153u90YXZaA_u8w73Fh3uwRYVL_O82_w1HgPMPkWHBhYJlqMC-1BOHpfZv35P1d9T9fdU_T1VvyhVH98LvN8L8-eD3LPk2-Ntr-d6gL9Ko8_PQxYCrgjf89IwcmL4l3opnKRTx-Ve7OZuniZu7mcwKPK8JMg5czickx1KnUwcs7lHmn5ucubGjzX9uttz35t-T4gLaJoFaZqkjNNfoelnKUVfQKunjT9DPM6HMo35CVEO_GiL-XiovdVtZuLHpmPKNj0h0a_Jpr5UWP6rFIaz4UhHNw3JpGd4qU5oGqbcybI0DlmSi9-mafi242D4xSaASQ_xhIbdnwfG97uO7ug0AIBXHS-nN1lvocWuKhGGq3EXsid72PAbdSRBq8_0I1_Zg7zA6snqoqAtF6tStxyOa0sO5cn_F_3HUMR5kAFaMxoe6j8OVWF4IpS-_4yFvPnIFbEXRpVCjq8daG7OF5o9QBDmhJdK6DZk77CrnzSP_r3h0XK7bU2VuWMxtaK7elM2KNu6zwJ9w7QrURTui_eO_rfVwYy9JMOrKxHj6aEOZlcpRZLS6N4t1vjmXUTAEQnQxh5JcH_dkcg0LnU_8f9aE_SAUXiU8DygCQ8HrR3fkjT4ff80iQusTd_wngMDeXu8eQmC-v4ldptMVweFAyIi_VnYY-dk8kvVKp00UGld_xI2ps_Ngk8bcTm8Dxl8wUWjQbBbrDk3oz0uVd3ukHQZuwv8qFMZMXXiUVOu3G5l89fufwZRIjyHhdRhwV-j_4mtzvnEkeakzFBp8naCNxO4AaLBxA7V9XaoVghaFRLgpGva1e12qzO9pg9fwCnRdP0tHOAIJaFaGvCMVlMv3idI_C8fojGt1j82yAfh3UkfFPxmgLdBxf1xTQCUCMIlKKFhG9NxRV-5f3fHtn3rUUVHu8sTPd0OGPTCIUKl6ZIZYtM5nOm5vukFYls_R0fHIpJlTNhuHVll1yXuaX93PJvu8SKIgNugOcoKV4UcrWuH6vZxJRQ6tChy03-dtn5HBM8UZ47r-9qLY7jno_q-MW5fU3Ncm-4E4ZyDuw55akk-aI_UFxPALHD6Umjf3reMx-l2PCQq2irsiepOcWdsXffCdpve4yNelPQBg_Y05u-tOkl4uBpsSZc9f-mKAlvLdIZNKMNz3oy71OMO9fPdac6dOMgBMfygz5ejysaDssbptQowaLY3WSsXFd4auVRgp1u0vekZaj9Ykp9dzQg0LmChc2_Kjp1r9WHTaSUTzZ0QYBwb7_U5yVsMYoi5SmeIe_TUhEHf29RSa2qyLqyPHcLa37KL78PpKwuAo7Dc-97FP9zFJz8BtZlrMEDHMJYu0dGsW8yNU1m2guM0avW3sUAxD7nElcnNVwSgzN5VUnhjBslSMWSySxgkCl4fuksQhsz1fZcCt-lsOSqdjXLy0XUwK9mN3YjBccN10j7bj0pjPfV8RZ1rSG1ddv2ZVjccTjKaakq2-Onjz__UNwg6KaBr3brXmdk0nCyrFbTWt4hgSdpL-gnsetA59Bp6izxY-ShddKdJzYV7Flz3AmwiMzd8GuDAYrizVE7vJPWNgHkP8j2_tUBsLqxdAwvR7ttfdtgKigeiA5j6G90nCbPAEWEmXOYeuE_yAcgErScdIOCsAlOaSaomSeDdkg5Z710vsTdSgBnBCDVmpPZuiiGmHQChlC6OLj58evv4IefTO_AOOhCUPuTO73FmUu7Q2tr6RVHeLdodgMYFIjResTB8ATOIPTvCwkQl2ej6pYTFSUwj3ZWX5eREOyKMXWEFljY9bureEdADwEsNeJ_-2UITUttBs4_daPn87X8BZ3N10g)
