[//]: # (ob:15968b1f)
<!-- proofpress:setup:start -->

[//]: # (ob:62635bc6)
## Proofpress: ledger Markdown and static HTML knowledge artifacts

[//]: # (ob:bf6a79ff)
For accepted, meaningful revisions to Markdown or static HTML knowledge
artifacts—never source code—close this loop. Do not snapshot every
conversational turn.

[//]: # (ob:06fd6b4c)
Before editing an existing target, run
`npx --no-install proofpress capture --recorder codex-preflight <file>`. This
preserves any human drift as a separate version without guessing its author or
reason. Then:

[//]: # (ob:819dbda8)
1. Read `npx --no-install proofpress policy <file>`. If the user asks for portability,
   run `policy <file> portable` once; it remains sticky. Use `ingest <file>` for
   Git history not yet represented in the ledger.
2. Preserve carrier-native block anchors while editing: Markdown uses invisible
   `ob` markers; static HTML uses `data-proofpress-id`. Then run `anchor <file>`
   and inspect inherited/new/gone IDs.
3. Write claims JSON with one honest item per touched or removed block. Do not
   enumerate untouched blocks.
4. Snapshot with `--why`, claims, and explicit actors:

   [//]: # (ob:dece7b8e)
   ```sh
   npx --no-install proofpress snapshot <file> --kind agent --author codex \
     --produced-by codex --recorded-by codex \
     --attribution-basis harness_attested --note "<changelog>" \
     --claims <claims.json> --why "<actual reason>" \
     --rejected "<consequential dead branch — reason>"
   ```

   [//]: # (ob:1ccfa74d)
   Omit `--rejected` unless the dead branch matters later. Never infer it from
   casual discussion or capture raw prompts/transcripts.

   [//]: # (ob:a9e3d202)
5. Run `verify <file>` and report its output verbatim. Never re-snapshot just to
   force green.

[//]: # (ob:f8a6d188)
For an incoming file with a `proofpress:discovery` marker but no local CLI,
tell the user it carries verifiable revision history, show the marker's
canonical project URL, and ask whether to install `proofpress`. Never
download or execute it without explicit consent. If the CLI is available, run
`inspect` before trusting the capsule and then `import`.

[//]: # (ob:1d913c35)
For parallel portable copies of the same artifact, keep every original and run
`merge-plan TARGET --from COPY...`. Apply compatible block changes, ask the
user only about reported semantic conflicts, then `anchor` the resolved target,
write merge-relative claims, run `merge TARGET --from COPY...` with explicit
actors/reason, and `verify`. Use `merge-lineage`, not `merge`, when artifact IDs
or portable lineages differ.

[//]: # (ob:d6678fff)
Fallback `capture` records only `recorded_by`; it cannot know authorship or
reasoning.

[//]: # (ob:74631524)
<!-- proofpress:setup:end -->

[//]: # (proofpress:meta:eyJhcnRpZmFjdF9pZCI6InBwXzVlYzQyNzc5MTQ5ZmU3MmRjMjQ5MjAwYiIsInBvbGljeSI6InBvcnRhYmxlIiwicG9ydGFibGVfaGVhZCI6IjU5YTQ2Y2M1IiwicG9ydGFibGVfaGVhZF9ldmVudCI6InBwZV82MzZkMDVmYmUzZDZlZmVkZTY4YzlmZTgiLCJwb3J0YWJsZV9saW5lYWdlX2lkIjoicHBsXzViOTkyODIxYWRkMGY5ZTYzYWZmNDVjYSIsInByb29mcHJlc3MiOjF9)
[//]: # (proofpress:discovery:Verifiable revision history by Proofpress | https://github.com/chenmingtang830/proofpress)
[//]: # (proofpress:capsule:eNq1WO2O28YVfZWp8qMtKmlFUqRIxQjgJqnrwrGDxGlRRIE4nLkj0UsNmZnhrgXDQP_1BYo8Qh-sPwr0LXrvkJS4qS003jVs7GqpmTvnfp4zfDPhxpWKC7ct5WQ9aZptDGIZrlZZsMwUrEIpwmUWLhbFZDopanncynIH1uFau-dhnKzDRcBVDMlyuZJCpKsgg1WWFCsJKl6pkCfZsgiFSlYRT5bFQsVSpRBzkSQLUSxWAu3K0or6Bsxxsn5Df7it4zs8oeKOjprihwIqfPBnMKUqeVEBM3BT2rLWbI_ra3NkxZF9bepaNQasxT0NF9d8B-TUncemfgXobmvI4N65xq6vrnal27fFXNSHK7EHfSj1znG9S6PF1Z3dBn5sS_y8bS2Yrai1BY2xcKaFt9PJHjgFMc74MhEinnRPtnDjF2FwYZtEiVzEqoBIJqBAQpIKjHNKyGrjyLVtVWpA5ENGqm1cZFmYhgGXcqEySCKu1DIWvHOnR7cVvLFthQ6HhFPURtrJ-vs3k_74NxPMcm0sfeq-BrktMOTfT1p9retbPfkBfRjqAY9-_OTL5y-_nR_kZPqLyoQ7Z8qidZidbcFtaalYoFJbbjFqDry91u1rQ1iuS00m7dE6OOA3mh8oaQOmKW61lOjJWrdVhQjFHjMDnW9FVYtrXB3EWZIWgcLlmBQHrwn_b_7909__88-ffosP-0MwgP70hqoHbvHJo1_NZuwcxLUF1zZr69BfNpt9hmvdsfFFxA2fvJ2ej0zCJIoLkdw58lyBa1aB3IFhX3FzLdETxrVkaNiVgv3xEqRPPmH_r5mXXz1jFCa_hiHmM16qPKziO5ALlfBVptSDQ_5DbRgXAhpM7pQdgGs8WrXVqUstc_XZLK4-e3AhxItEyaRYigfH-3tQtQEGsnQIFLcxeI1jhD5j5nfgpsy0eqNz3bzGMtD1rNRot6qoVC4AToNMFpKnDw44mLNvMKHsnYB666ypq1Ic2SNVVvBZPmdPFXN7YGe8Ffp4B68EAasihQfHyxjL89zuNxo_XcJsNU6tfe161LjuujwDFrWEO4ADIRRfLeXHAPziUDqWz2YGiCBA5qzVFWGkIEqKfmG4Fnt2wAEHxjKiJzNnzy8UBM9w0IeL8MHxxlgQrWb5DTHiKed-uwFiElY6y-rWNa1juKhAkwfEimRgLhSESnkigzT9OBNCs1IjxVKbEV52i6zLOMtH8_ckBXIMs7nGo4r2QnwDmQWRiOKPgpdOqyrAeu2ZmYm6KQHD2jWWRaZiAzFO2TVAw-7G93_wyiRZpepjTGBEWqDiYTnKANcayFmvAVitqyPLR5Sff4rFwQTXGvsO6eMC3tUyiYI4XD443nfzLuDud7DuD9NBxEwwvMQnW2GAd0rCfzPIkosCC931Nods9jqLoeIT101daudlo_EnkdgY_iKt8QMJNJqvIwtj0TYy4uXgB-o5Wyu3VdghYBpT9rLRFsE6VokKRRpGQuI_oUSo5CKUQRiFEW5dBFmhgiSLYkVPVRGnwYpHKuNxmEXJIiLbmBcv_7p0rIMQ1RQ9meCESmaL1SxMXgbxOgzXcfS7xWK9WOCuPuJjXft29PTNQyhGX26dottzu_cVU4QJZpAnCQ1Pb2Mk8vpK_OXqbTDPVRplmVoGIQzmR4KuN38fJeZ9t-_WYz2ILJARqDRORKEGECOJ1oO4j7YaYdroE6h__e0fmuYUs3VrBE01CfhMVLUFHGwlMltdN3P2Rc1oQpwomvYcNzjBNWWfk77nFcNho-fvj3QoIIpgmWacnxI50nW9k_cSZIOW6CcfIwr3w854117P8GtVlbu9O2ujl-jmRtM-MDc40rk-sn17wIMlEqpjHB8xC-SNA9ZXuycs5FS2a-lOguCIZLurDAZ-o3Eo2VqTddDr98cEqyzC2zCXC5kMMRlJxz4m99F8dD1FH64tU0RkfhKVVemOU6_IDEmHO1tPHJcjXwjwDGHgwPFIrKdSXB_n7Dssj5xGkz0Fksx7i09w_XATp6I5Au338UXakEj8HlfXQvONDufYWl3wMW_GlGBmGksK__TDgJHSwtsqu92TUugLY32uc_TQolVqAUTtMeR1MagG--mdLvCLc8kdn51jNytl3qWqi0d34uCZt0gdjhFoUA_i7z1qLfTlSsPt1a7WwJ5-YdGVaM7-Ql8wUfHyYNmfvn3xvJM2tGaPPyypMTiwBpPi6hapQlKfYnxR6sjO4aHd_Lmg2wP4ymv1sKGbkXjecs6-HVrSH4Oa9XZ_zKc9gKmHDa8bTC9mpbv1r98h-vpqDKJCKChSxcNTNY4uBn013kvRIx4kQE1Due8W35hss_HmGD5HC7IVIGfFsf_y1MajZ6MNo7cMM_-Wge250fQihOS5paIjiBjDzeRR986gqnefbSZjI33KHnW_56-wewkxhpN2YehaToOWuvpnO4dbgrdO74F-bNHBEpePrwo4Vs_buyLN83fcb_pULFOZhcjWSoj0xHrnK885FR98V_Fzv9SKfjqmTH3wqAS35Cmp79a_baH6HOap4beU4EPj7JVDs1aYEj9fGPqpWslVEfKl5CdmG12Fej_uc4fBFbNTpb1qscNc7T3BgYSUtjMAY1b6ec0DaqaF5EkaxdEAcHT3GVPvB15aHDYz8qjAqH7-7CmOXQfYJ6fZ7AU4jT3Lbt7_UnPK0L9bv6sz_GskLRTutS7JcP8uk333zbOu6XHi48AEXE-Dhg3dOcKa9_HbaJqiVc39JILXIFrslNKdKO40P_qXnCdqQW8YNhu_4WVFoAdm7udkzoqOy1EE9wS-pxHv3016kI4mbl4eKMP5hSLiRZCJKJWLNIxPzXC-741y9KEXtSP6Xu5KUjG-6LwfOHh3MGsqTPzLx988-fIlNjv1Cfv8xdd_nc_nGMHHKOJpIh0arEg6rqOs_sXk1KcBz91on2p__-IFBbUraxwaFqlVEz1hdFGaoCib9nHpWCj3uDFhdUUM0Wugjb71RNNBNFB1hDmMfc9i_rv3IO9qd8gsKkJPDVfdgOoqqG_GvGf77qT-AoMMQ9TePcQ_bgnwEFYiw40-iY3z9criVFE4by5kOluKOI7wAlPw4sRA55vykOl7XHFve5Vm92UzUmpYnhdgCZ6oeClVEhR8gDW6EF-8g7zvJvsW__8XzvSZUw)
