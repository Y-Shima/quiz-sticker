import type { CharClass } from './compose.ts'
import type { Rank } from './quiz.ts'

const CLASS_DESC: Record<CharClass, string> = {
  warrior: '剣と盾を装備した勇敢な戦士。重厚な鎧を身につけている',
  hero: '聖剣を持つ伝説の勇者。輝くマントをなびかせている',
  mage: '魔法の杖を持つ魔法使い。ローブと三角帽子を身につけている',
  healer: '癒しの杖を持つ神官。緑色を基調とした神官服を身につけ、頭巾やフードを被っている',
  monk: '拳で戦う武闘家。道着を身につけ、鉢巻きを締めている。素手で構えた勇ましいポーズ',
  gambler: '陽気な遊び人。派手で軽装な衣装を身につけ、トランプやサイコロを手にした楽しげな雰囲気',
}

const RANK_STYLE: Record<Rank, string> = {
  EXPERT: '豪華に！金色の大きな装飾の入った立派な装備（細かい光や炎のエフェクトは付けない）',
  DEVELOPER: 'ノーマル。標準的な装備で清潔感のある仕上がり',
  BEGINNER: 'シンプルで素朴な装備。初心者感があるが親しみやすい雰囲気',
}

const BACKGROUND_MAGENTA = `【最重要・背景】
- 背景は完全に均一な単色マゼンタ（RGB 255,0,255）一色だけで塗りつぶす。パネル、地面、影、グラデーション、他の物は一切描かない
- キャラの体、服、装備にマゼンタ（鮮やかなピンク）は使わない。白い服の影は灰色にする`

const BACKGROUND_TRANSPARENT = `【最重要・背景】
- 背景は透明にする（キャラだけを切り抜いた画像）。パネル、地面、影、背景の色、グラデーションは一切描かない`

/**
 * Prompt for the character only. Text, panel and layout are added by the app.
 * `transparent`: the model returns a cut-out PNG (Nano Banana 3). Otherwise the character stands on flat magenta
 * and the app removes the background.
 */
export function buildPrompt(charClass: CharClass, rank: Rank, transparent = false): string {
  return `1枚目の写真の人物をモデルに、ピクセルアートのキャラクターを1体だけ描いてください。

${transparent ? BACKGROUND_TRANSPARENT : BACKGROUND_MAGENTA}

【最重要・文字は一切描かない】
- 画像の中に文字・数字・記号・ロゴを描かない

【構図】
- 「頭から足までの全身」の2〜3頭身のデフォルメSDミニキャラ1体。キャラは画像の中央に置き、画像の横幅の約70%の大きさ。上下左右に十分な${transparent ? '' : 'マゼンタの'}余白を残し、手足や武器が画像の端で切れないようにする

【ドットの粗さ】
- 非常に粗い大きなピクセルのレトロゲーム風。キャラ全体で20×20〜24×24ドット程度。1ドットは画像の幅の1/20以上の大きさ。1つの部位は2〜3色のベタ塗り。炎・火花・光の粒・グラデーションなどの細かい効果は描かない。顔も大きなドットで体と同じ粗さにそろえる。アンチエイリアス・ぼかし・細密描写は禁止

【輪郭は白のみ】
- キャラ全体の外周に、白い1〜2ピクセルのドット縁取りだけを付ける。他の色の二重の縁取りは付けない

【キャラクター】
- 写真の人物の特徴（髪型、ヒゲの有無、眼鏡の有無）を粗いドットで反映する。写真にない特徴は足さない。年齢層は写真に合わせる。かわいい/かっこいい親しみやすい見た目にする
- ${CLASS_DESC[charClass]}
- 豪華さ: ${RANK_STYLE[rank]}
`
}
