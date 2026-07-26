[//]: # (ob:9ccff6f2)
# Concepts

[//]: # (ob:72d6cbd2)
## Workspace

[//]: # (ob:0a649b31)
A Workspace is the durable home for related work. In M1 it is an Omnigent
Project plus OmniCowork extension data for the backlog, views, team/Pack
selection, Decisions, Attempts, and Outcomes. An offline-created Workspace can
remain provisionally unbound; after binding, Omnigent is canonical for Project
identity, session membership, and runtime defaults. Project memory/context is
not yet an available M1 dependency.

[//]: # (ob:392aa34c)
## Work Item

[//]: # (ob:8fd55d02)
A Work Item describes the outcome we want, not a particular chat. It can be
prioritized, assigned to an agent team, run more than once, and linked to
results. It remains alive when an Attempt fails, waits for a person, or changes
harness. This is what the board represents.

[//]: # (ob:1938d703)
## Execution Attempt

[//]: # (ob:395f85ee)
An Attempt is one immutable launch snapshot for a Work Item. It includes the
selected harness, team/Pack snapshot, structured handoff packet, and reference
to an Omnigent session tree. Retrying or changing harness creates a new Attempt.

[//]: # (ob:55711793)
## Run Tree

[//]: # (ob:d1920320)
A Run Tree is the observed provider execution for one Attempt. A harness may
delegate to child agents; OmniCowork projects that native fan-out instead of
reimplementing it. Run state never overwrites the Work Item's planning state.

[//]: # (ob:355ed788)
## Human Gate and Decision

[//]: # (ob:6bf5abc5)
A Human Gate is a consequential question that blocks progress. Resolving it
creates a durable Decision and may launch a new Attempt. `waiting`, `failed`,
and `done` remain distinct states.

[//]: # (ob:3fccbe24)
## Outcome

[//]: # (ob:d14e4e6b)
An Outcome is an accepted result linked to a Work Item and optionally an
Attempt. Coding and non-coding work share the same lifecycle; typed Outcomes
distinguish PRs, commits, tests, documents, spreadsheets, presentations,
datasets, files, URLs, and text.

[//]: # (ob:cd1b24e0)
## Workspace Pack

[//]: # (ob:73548c23)
A portable Workspace configuration: team references plus existing Omnigent
MCP, skill, plugin, policy, and deployment references. Packs assemble the
open ecosystem; they do not introduce a new plugin standard. Runtime defaults
already owned by Omnigent Project `config` are referenced or compiled there,
not duplicated as competing Workspace settings.

[//]: # (proofpress:meta:eyJhcnRpZmFjdF9pZCI6InBwXzE2N2NkYzQyZjM2ZWJmYzRkN2JmNWIzMyIsInBvbGljeSI6InBvcnRhYmxlIiwicG9ydGFibGVfaGVhZCI6ImEwNTJjNWIwIiwicG9ydGFibGVfaGVhZF9ldmVudCI6InBwZV80NDM4ZDhjYmE3YmI4YmYxZWQ3YTFlYzMiLCJwb3J0YWJsZV9saW5lYWdlX2lkIjoicHBsXzQwMDc2ZWVkNzBmMmM5ODJhYzBkMDIyYiIsInByb29mcHJlc3MiOjF9)
[//]: # (proofpress:discovery:Verifiable revision history by Proofpress | https://github.com/chenmingtang830/proofpress)
[//]: # (proofpress:capsule:eNrtWllv3MgR_iuN2Yc8ZCQ1zyHlJ8EbJAtksYaxyT6sjFEfRQ0jsjkhm9JOBP_3VDXPsSXqsLHYIDYEz4hsVnXX8dVXRd2vRG3zTCi7zfXqfLXfb714o7QK_SyIQWYq1BuZRTIIVuuVrPRhq_NraCyubXbCj-Jz7fM0klHAQyGUF_JUiojrAOIo1DyMY-6pzUaAD6HMAu1JGXtRFkgPlwRJkmmUq_NGVbdQH1bn9_SL3VpxjRoKYUnVGr9IKPDCP6HOs1zIAlgNt3mTV4btcH1VH5g8sHd1VWX7GpoGn9kLdSOugQ51dLmu_gV43LYmgTtr98352dl1bnetPFVVeaZ2YMrcXFthrpOAnx09XcO_2xy_b9sG6q2qTAMGbWHrFj6uVzsQZETBI19Fkq-6K1u4dYvQuLANwyDRiZJiI2UiMw_0RnigyLr7qrZ0tG2RG8CdDx4ptiHnmxhwKc98lSa-UFxz35fdcfrdbZXYN22BB_Zpn6qqdbM6__V-1au_X6GXq7qhb91t0FuJJv91pSoNv60-4AmGaEDFulLNGZ5Qwd42pyX56SWxIqytc9ladNFWiiZvyNqiNrRTvId-BSeytbuqpj3d5IakNge8U-IdI0pyXre39arBB1HW6ty0RYE7VTv0D3QnlEWlbnBtqlSWxZmPy3HjFn6jc7ztj4AXexVCa6d7TzEEd3jlOzZbZQ97UkyuwzBYfVxPCja-jpXUxwp-qeqbBqMNFjV8x-brFnRwEYepDLyX67iYVLC8YXYHTLe1y5ZdVQLLqhrThpJKsztcecp-sHin0A0T0572ohZHGwpSX4ggVJ9tCB93nnrq0MO6hUMjDkQRxvTLdVxMKpiGRmHQQXf2qrWKjn2HP8LYNTOVZYLtKYpVW4iaLRzaSzFPNzw42tD71jxx3G7FwkGDNMqSCOAlci9ILHlUGPZTaRB_jWXwGyiXXazPDIbeHb7aGuCUXeBZF46oEIz9EPjDgcbeIX4-N6KHxUupE0RhovzgldrwLD08zrSioCy_xhAnO5wzC6LEAM-gBkzmhu2LtkE75Z_a4MN6wMQVFh0y2FbVIDpAcncGgIMtaNikMvHDzAsgybhG8I11SisxnJzMYV89bDMsIOpmX-XGuipUO02EWsNvBFofCO-LXB1mEuY1YCbEVZdXloemyuw2Q19Ava_zvgo10jtXIYa3v0m1DmWsfN_jodZJrFLpJ7HWWoRSJT7nmd5knoDAT1UgPC-VGc-4cBDbWGFdNem8dZ4iKtOFlc_9-IRvTvz4Zy8659G5t_kz5-ecIq03OK6KBYQeMgSMkunq_VesQC7yugKxE82OkjrZZEpmIUINwauTMasZfVA-VQx6YcrnXuR7gRd7ahA2qw-DsCdxvxcHXibiTYiRBukgblYKenFfAvFMYo4V1fWaUU4160sjCElOXNqoXZVjzqwRYzTCSIEUCUUgpRAyL3KbQ3PKfkFmxMStyAunMLe0BVm1-IStUNoMnerW2Bz3865jW25ftB889IlGAkVM5LBmJZTuk5SOgHZpNGSiLdDnD6BXby4dyVgrwVUg48Fcs0J1bP2FAtSL4x73RKBU5Hn-IG5Wk46s_7pag3zFOm8otJOES4P5WNVo2f-ARgMgbl8bIEMSyjvHODxbkykZWglQD96hyOzshTBwA53lkf45c7GfkQyTU-5QmduXrEStMSKIIRLyLFg0lWEW8GSj4mg0wawKThZ9tMb1ggJPJylsYr2J08k1Y9kbbfn6okYg2tuoFAeKlwKuMebJemqXF7q7iQZBHagBjYeUUyCmOgOPTmycIdE6CK1krry-NEV-C4ygDc2M9JUuH5wE8ij-UmJy3PZe73uJk1JQKpUu8B2zXjCz4FhyuQwTnowYNKvED8DGQnHtZUYi5F4oslBAMkLRVG9Hi7--hDYWVY5-ujQ_vn23Zs1NjkWN1lznBj9dPeuCU8O-qA69RQZpp-4kDQU7lLQNtOGlqfaIKmi1jvi_6QyuK2dvrFh1pVvcp2AG7npV5B6jxQNm_vCRrPJAwwM6t5-2O655IuGfXX-4Peq6P9e49Dfe55jVtf6DdE4u5l_XOD235ygrjf23U_8Yq3wuk3-GqAc5-F9GiLhAW5R7uyTy2Qz8RVI_22gUbTxvk37WLLCfa4CnO4Zh2cKmtZf6PPD5izVcjAoGvlDJBupbREKM_ttcQz1DXSrTlYHeCEs9YRQh30ySo_38rUUgZH8lICYM-B6Um9A8YYDHn1qwR4zZIqSKvlT_xVw9FSPmZjqY5shfRMFcvrviQxW1Y5RkuGusp0vmyZSS4IdH2_up4whPmGNatRgOIYQQy5fKvzCD_L7yCkUgBVQEiUJMpAItMXEdsma1cNwX9XaP5RPiqypEXj6KTJ8-_wjqLC2bIcrSshlELC2bpf2RxR9J3EfXzJLp0TWzgH9czhR1C_sZI-fRNTN3fnb8DzMX36_udtS_XjgmlglzgjTY9QRYP2mEikHUF66pkzi8QXKAHSk4NvG2oq4A-ZXrIoZWxl1zHAwDtK7w8Qybjram_mTn8lX3uU0XBg1dXev4BxY_1H9mKnPSfR0YOt6_y-0OO4_6GgN9ZJ59o0LkxKHk0MAIg51RfUpN6rNnBgsz3n5m8H1ngTFF1kPZWY9wvZ4h03rEsvWQv90xKbNYdWdwR7t8fzqbN0zt9XzqcP-t-n-r_t-q_7fq_0es_s-fvH46eYzXk9zz6OPDU8anJq5fZawqY-lFAv8lWZCEAfdDLQMVBn4a-ZgzsVCRjDyeekpFm8gLvCDUHPFIbBIuUnjW4R6YsXoJ_jwwYx3fRH6bsboZa-hjQfGDyPPhq85YDfvR6-ehs3HWpRnGn26MMuM7qAiMG2ppYYWT6KZ1xwNaN405o_y5NN1I1jGA7yfu05ernvT0yd2cMsz0Kssook96ljIf-QhDI8NS5KarAiRMFMWBtcZNc98wkVmsDBJTFi24nlhSTkQOSVWuEB1p1_0BLw2WEsRMe1iP47oSStnxkm53A6Mah7vjcLibAp_14IFKLg0Nfw5gHUiNA2e0sYY9GFSlDr_fbHiTCEhFEnEv4__Ds-EfaBRHTscYdUPOOzfOHzmP49hEj0WONJici3tEB1LIVfVAry9Nz7e_bNgcSC60zHweJXxx2PwQNXvcVV6WKsRpZGO-vzB6ns6M2yfGk5dl27_EEy0yftYYsW92le3tMLrWmTE3qmh1590hM9HavWFmaTuKwaywdasstjC0zmjMTkZ_oAK2T45hSHppOi-PKXc8_X4Ptj64dqb3CH0fOyCX6k0_K-2PuOCETAZc-DxOJR-dMCOzRxP_BZY6YLXcgK8z7HeCbJA2I65HY__XMVJL0__hsIuD_zdzsN0PrZ1jcUZYCv6xWzUNugsJTkapkpf7ws3xyay5de8P-kbUID3BzeB_d5iZfWqPcfEnGpULY-g5t37pRQsSihDpjNRJOAbpxKgns7-IGw-vAiBMufJjVDD6dEaXRy-8nvjSWxVoquK2s9GlmcJuKJPDTt220VFDVh0HJrsiqEEpV2t2ReAD-opeSuIzVxq9ftXjFdPu9QMWCmfZJViRQsZpHMUqFcFo2omNT6Zd5Nkj-fDD2BNBkmbeFNAj9Z7A5NWkem-HykslebTL225iQUtmA4xuKLITDu2BNaKkPznIQB1UAW8YnWOiAJga3TubNm927N17RCW8XubWwVNDH8j8Wgp1_NogYgvd7ADotx6-3RshektMFKVxdzL0EX784_3fe8ZBNvid33XxKEszrMjgp-r_6l0XYdERgcJUKchvBzcB0vQHkJ-Os9hVd-Yr9wZz3J125aMq95RztIka1h3n0u0eD-YIo2jcEnDWmIyIkUBXmofevX34-F_BoOzO)
