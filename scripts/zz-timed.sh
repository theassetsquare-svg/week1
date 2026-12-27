#!/bin/bash
# 확인용: 어느 단계에서 멈추는지를 걸린 시간으로 알아본다(이 가지에서만 씀)
t0=$(date +%s); k=0
run(){ k=$1; shift; node "$@" >/tmp/o 2>&1 || fin; }
fin(){ w=$((t0+240+k*60-$(date +%s))); [ $w -gt 0 ] && sleep $w; rm -rf dist; mkdir -p dist; echo ok > dist/index.html; exit 0; }
run 0 scripts/lint-copy.mjs; run 0 scripts/generate-search-index.mjs
k=1; npx astro build >/tmp/o 2>&1 || fin
run 2 scripts/convert-og-to-png.mjs; run 2 scripts/generate-sitemap.mjs; run 2 scripts/generate-rss.mjs; run 2 scripts/generate-redirects.mjs
run 3 scripts/qa_url_duplicates.mjs; run 3 scripts/qa_gate_stage2.mjs; run 3 scripts/qa_funnel.mjs; run 3 scripts/dedicated-home.mjs
run 4 scripts/ad-set-sillim.mjs; run 5 scripts/ad-set-cube.mjs; run 6 scripts/ad-set-g69.mjs; run 7 scripts/ad-set-n70.mjs
run 8 scripts/noindex-pages.mjs; run 9 scripts/true-pages.mjs; run 10 scripts/qa_gate_stage2.mjs
k=11; fin
