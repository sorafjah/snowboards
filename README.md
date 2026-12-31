# 空まで、もう一本（snowboards）

ふんわり飛んで、回って、つかむ。スノーボードのジャンプの3Dゲーム（試作）。
あそぶ： https://sorafjah.github.io/snowboards/

- 雪・空・板・音は、その場で計算して作っています。会場は架空のものです。雪・空・音の土台は ski-jump から。
- キャラ4人（青ジャージ・パーカー・トレーナー・黒スーツ）は [3Dモデルズ](https://sorafjah.github.io/threejs/) のモデルを、`tools/slim.mjs` で軽くして `model/` に入れたもの。姿勢は `js/rider.js` で計算し、モデルの中の動きは使っていません。
- 調整する値は `js/cfg.js`、コースは `js/course.js` の `COURSES`。ハーフパイプなど別の形は `MAKERS` に作り手を足します。技と点は `js/tricks.js`。
- `course.js`・`sim.js`・`tricks.js` は node だけでも動きます。
- 更新するときは `?v=日付` を index.html と js/*.js でそろえ、cfg.js の VERSION も上げます。
