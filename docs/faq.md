[//]: # (ob:d5a50e7a)
# FAQ

[//]: # (ob:fe99680a)
**How is this different from Claude Cowork / ChatGPT-work?**
ChatGPT Work already provides capable Work chats, project context, files,
approvals, and scheduled or monitored tasks. OmniCowork's narrower bet is a
provider-independent Work Item with explicit Attempts, Human Gates, Decisions,
and typed Outcomes. The work can survive a failed run or harness change instead
of existing only as one provider's conversation history.

[//]: # (ob:ae63121d)
**How is this different from Codex or Claude Code fan-out?**
Their sub-agents are an execution technique inside one task. OmniCowork does
not reimplement that tree: it treats the whole harness run as one Attempt,
projects any child sessions, and preserves the Work Item across retries,
different harnesses, human decisions, and accepted results.

[//]: # (ob:d1142648)
**How is this different from AO / coding orchestrators?**
They usually organize coding around worktrees, PRs, and CI. OmniCowork is
domain-neutral: coding and non-coding work share one lifecycle, while typed
Outcomes distinguish a PR from research, a brief, a spreadsheet, or an
external action.

[//]: # (ob:a47ca2c4)
**How is this different from Plane, Linear, or Notion?**
Plane and Linear organize commitments; Notion organizes knowledge. They can
remain the source of a request or context. OmniCowork organizes the actual
AI-team execution and its results, and can integrate with those tools rather
than duplicate their breadth.

[//]: # (ob:78709aa3)
**Does OmniCowork create its own plugin ecosystem?**
No. A Workspace Pack composes references to Omnigent's existing MCP servers,
skills, plugins, policies, and deployment profiles. Omnigent remains the
runtime and capability owner.

[//]: # (ob:9b63e777)
**Does it phone home?**
OmniCowork itself sends no telemetry. Omnigent and configured capabilities
may contact the model providers, MCP servers, registries, or integrations the
user selected.

[//]: # (ob:d1d05429)
**Do I need omnigent?**
For the M1 real execution loop, yes. Omnigent supplies the Project, harnesses,
sessions, hosts, sandboxes, MCP, skills/plugins, policies, and deployment.
OmniCowork adds the durable Work Item/Attempt/Decision/Outcome layer. Demo and
offline backlog modes can work without an active runtime connection.

[//]: # (ob:b397a416)
**Can agents use it too?**
Yes — the CLI/API should let agents create and update Work Items and attach
outcomes while Omnigent remains the execution authority.

[//]: # (ob:870db042)
**What does Proofpress record?**
Git remains canonical for source code and file history. Proofpress records
accepted revisions to OmniCowork's Markdown/static-HTML product contracts,
including stated reasons, actors, claims, and consequential rejected paths. It
never records source code, raw prompts, transcripts, or private reasoning.

[//]: # (proofpress:meta:eyJhcnRpZmFjdF9pZCI6InBwX2VmMjQ5ZTdhMzE4Y2NmOGM1MDFmMzg4NSIsInBvbGljeSI6InBvcnRhYmxlIiwicG9ydGFibGVfaGVhZCI6ImNiMjdlMGRlIiwicG9ydGFibGVfaGVhZF9ldmVudCI6InBwZV80MWIzYzAxMjNhNzc3NDgwYzI0Mjc1MzQiLCJwb3J0YWJsZV9saW5lYWdlX2lkIjoicHBsXzQ1OTZlYTdlM2IxM2Y0NjkyM2U2ZTM5MCIsInByb29mcHJlc3MiOjF9)
[//]: # (proofpress:discovery:Verifiable revision history by Proofpress | https://github.com/chenmingtang830/proofpress)
[//]: # (proofpress:capsule:eNrtWuuO28YVfpWB-iOAq93lnZTyo1g4SLJAnGwNo0GRNYThcChOlppRhuSu1YWBPkSfsE_S7wxJiWuvtb4VRRr7hy0NhzPnfOec71zkuxm3rSq5aFeqmC1n2-1KlkG0kCkP_UyIMhOx55dhlsWz-Sw3xW5VqLVsWuxtKh7EydIvPb-IwiKOwjDx4zTHNy_giS8TkS2EWMiQB35U-nGRiCApowXWZVn6GU9FGBU4t1CNMDfS7mbLO_rSrlq-xg01b-mqOT7kssbC36RVpeJ5LZmVN6pRRrMK-43dsXzHLq0x5dbKpsE7Wy6u-VqSUveWrflVQt3O0oFV226b5dnZWrVVl58KszkTldQbpdct1-ss9M7uvW3lb53C51XXSLsSRjdSA4vWdvL1fFZJTiCKPEilV8hZv7KSN24TwJWryM9D4flByNM0jTJPBFGQxmFEkhnbkmqrWmkJyUeL1KsoXiSSpzLM_bCMkkUQykSGC69XZ5BuJfi26WooHJCcwtiimS1_uZsN19_NYGVjG_rUP5bFKgfkv8yEKeSr2UtoMHoDLi6MaM5K_tvphkz0IW7C29aqvGthnVXOG9UQ0NxqEhLPYFLpjuzaylgS51ppOrXZ4ckGTzTfkN16seazBi_irNlSd3UNIUUF08heubw24pqkjXnsQRxsh1Va-YpU-Pb8r_g-nM6Lwl27Jc-Rt1j5E-s3tLstXUe2gt1nr-eHY0u5WCSZ90HHPnnyvbllqmEtXJMVqiylhQVYac2GPa15V0j21Nwae83O2NOKt99dvjihr3958uQgzZZbfk-UwvejIImyzybK-U-4HxhDZ2Ys3L5pLScPgRxX-kV1RBYepYIHIvpsslzWXMs5-4E8384hDvvRkP84UfDwiCxplnoLzsMPk-UbIxv200arwRLCSpANU23DzK1m27pbK80QJr1TOjl-NKfsnP18RJZFnoQSgf0RsqiWbSujJavMRrrrJtJBLFmXDGRTNEwb1spabmQLwjzmL4UXR8HiQ2VhF0xLWTCD69cwkJPlW1gECNWM01IzZzvZnLKLljUdCEpB_uqYjfJwkfLITz5MlqdcD_cx0C0h1BrjxPk7Lvz3P_8FV0Io_XBxdn55wZrKdHXBatm6l96U5uV8JMIZMg3xyaq3Od3qnozUJlcJ50GUp2EoQwDI40IGpYwXtFOb1p05cDUbuJohfMT11ijdutRj3U3EV-M3oquXRPK1ErvJCVPinxziUspH5oTGlO2qRFhLu7VqSD1N7i9B00JkScYzHsaiSDkvRebFSZjEXMbcC3NRBFmYlNIvMykK_InzvEzyKI0WsSDqaVreuhTSG2yZgY9pYRZ4QXLipSdB8sKPl1689NM_e97SI4EGwLHLE6nM8lTAOw6rd58n7Thn67NCxZuKqKEgbpAiDnKS3Z0xSRSDHx5JA8M5oiyzIl9kZSHK8ZxJZhjO-RTeJ76VqGEksc4tihHGQc2aIOLEg6dTrnK7mnFb0VnniT_Towtw1fJK70wHDl1zrf7h4gaHcrehQVUEnhWVMYgod0ep1sMJ5xcgFr6ZM9tpF22VNd26utJc79z9FItsyORzxnUBTmi50o425SspXM53D0zXopiSDClF1Y4pgInZSn2lG9NZId0uYrWTylBBcPoAfQzw-0Xqe54XlAs4zmjGQzZ8H_gfy3XAvms6Xte7A27Ddg4QICoh31opofjl80H7pxf37KKaK12YDQA50bLDBfWSYBwPbPAOLNGCxOUBIDqH4HNEd0LI0y3zK31bSdCbdRyH-q6rHYRUE83pO_KkqCAGy62SpUuZOB5QSKuJp4Vzm3eDmgQiTJAjZO4lI6iTtP4-oD6WtHWvXf98iutmo9oNceLXwxsTjK61ua1lsZanzJlFcLiMlYSqg2LwHlNCdarGYUm6eUgr9-xxOJReBCIw8JU-vzghL3_DX8kEPcqDbcVgrLWlusDFGspVBA1yUI29nIxzpVvUoghB5EBB-7CoLEwCDmmrI-iDmdAJxSJJ-N6lJ4XMHv1PKFPGaGeXaIQI9C2kJyWdCQWhYvZR_RXFLxopcvhnTy8RmJa4B27YXKu6Bib9VfSBMpiSA0yF3NZmR8ZkaEVKVVNdsOeK3m4Ofxix060aPB69Cs9Vrdod6SHtEaiiwssiZKIs9veOOqmz7kP1cVXURGIn3ECKciInFL7SG75zjgZXci61QTDWpPeNKgite9BB-TUQtQ4qeOjoTPC4ARDqIYkC0Y4e5T8vL-LQ8708DYID_-2ruwkCH127OUonQYmM8U8DHHLzSvY67d3g7FEvOGXfyI1xyLgQGsBBsCI7U_hhoegIP8SxCysQIRsLPUJXy8eoq_TTPI95mS4WcsRjUmHu8fik-hEvDcFGCnbbgj7uc2zjVtHMcoH8OHA5UnKFAHjQ_ad04_peuP5bKr58TVo-0K_LQrVvduuu9weUb68_3N33wwvXfA8Pnit00rb43zf-Du-P6_sfb9DhiqpU7uJ3trMyCf3ALz5fl08aUNDvyz78VXJ9Ak_51C7_PfR5vPV7j0OQjYrci4IPA-Vn1LWsICo-DONY75Au8r5Th7AAPxiNvFmzElA1D3RsouZq806Dv6nLO0x6T9p3YH3sqAmax7ZN8Lp_48sJgHez24q6v3PHD4NHkBflgGjjys2RjSc58msQLPo5Oa0EhrJ0rP7dGjVnVOhYg9dLFN7IYcTp3YaKFCncwJQWxhv6gBoKHlfunsEkJ2OhPNDavC9_NtKukVv27HbZT1JBhT3DHfI72gtk9Ncf0HEfGYsOHTciyapyd4g05VJpH2-Ol6FNO1FuABfl-rO-ZhtSlRGdK1dckQm3E-hKTidN-6FHnbbud1_Y5w_HPu8_FXpzKhLMDzouw9cPT0AemwZ9npGP8BaLsIginqdRHuXBIlukeZGLMJeBiCVHDSWyNCyDJE8kEn0QZNILw7KkqYkbkzyq3APzHz9b-osH5j_7n0Z-V_OfZCGCLM9kEsfhf2v-Myz0VMZr6iB3Y_U85IJxyDMQ3fBL1tj6zpnrvlCr8y29x0fGa0Qli66mtsCiMNcKVSW-tLy5bqb9MnpAza01t2DFXLqsxF297rqbE0Sd3NLsAirt6-A-M8hX1P8its5R5G22JNz3Lud8Rz_gzdESjKmHZkm4GkgjkQzpxTX6fQKjjqHp7I26oY6BMhj20UwEkt9PWminUE3yAsV3eWhdja53lI6oAxwF_6q5N0kbfy880l8ERRgUgechIA6jkQNJv5e5j1OwGzkpsE6XnwzNBjJNP8AZ24RWikorVOykKrVQpBQZ7d6Mg8juSiNHgtfUZksNrabmFDxIcyQ3gGop6_Y5-rYy8KIRSkJ2QGuw3NwZfEjrGt0uGhoa0zVD5UDWI1alHrc_8eAKQ91hZd_zXukDJtMG881ixDVSQshtS7buRzBHjJPlXKSeLBay9H9vw8DxEOyelFl96VaRA5AlalVKsRO1nA_tpIuWKz2GCyt6Z-9UQ-Pfy-e9Ug-MBDlrtsQjTSVlO0wIr_SXEeGXEeGXEeH_2YgwLsvABy8mMvM-ckRI0j7z-0nhwfFrY7bDxHAPwH5uSK8MXeB8wvHwiH3CeHieyN57nHjPOihA-0vf-s3rbMhfZ2OpcTbQJav5Dr7TTyVxNtULJVXWDHnkujZrZyHXDfREPB1JgiBvDn3tH3s2OYk2P4mDMMlKnu-JadKu7VX8hGasJ3CaAzpdiDP2ddvbpyHsJgVE_9_C9tS1r22fcXtdgEnOqJ9R4uT7F89-YOM0mkLWwt7kvEqLunOZ2c1T6Eze9KWKG8jOWT-WGscm8HbkGBpI1Nj6qwtVtgX5uyk7ijP0kXYUdaob4p_fkgh9yQwBdCOscl-AAhq5GzJsfz3keWhe_PL1fwCApFp8)
