/* 常用句：[檔名, 中文, 日文, 羅馬拼音, 其他說法（講到這些中文也會直接用這一句）] */
window.PHRASES = [
  { k: 'hello', t: '開口', list: [
    ['hello-1', '不好意思，可以用翻譯跟您說話嗎？', 'すみません、翻訳アプリで話してもいいですか？', 'Sumimasen, hon’yaku apuri de hanashite mo ii desu ka?', ['可以用翻譯跟你說話嗎', '我可以用翻譯嗎']],
    ['hello-2', '我們是從台灣來的。', '台湾から来ました。', 'Taiwan kara kimashita.', ['我從台灣來', '我是從台灣來的', '我是台灣人', '我們是台灣人', '我來自台灣']],
    ['hello-3', '請對著這裡說日文。', 'ここに向かって、日本語で話してください。', 'Koko ni mukatte, nihongo de hanashite kudasai.', ['請對這裡說話', '請對著手機說']],
    ['hello-4', '可以請您再說一次嗎？', 'もう一度言っていただけますか？', 'Mō ichido itte itadakemasu ka?', ['請再說一次', '可以再說一次嗎', '再說一次']],
    ['hello-5', '可以請您說慢一點嗎？', 'もう少しゆっくり話していただけますか？', 'Mō sukoshi yukkuri hanashite itadakemasu ka?', ['請說慢一點', '可以說慢一點嗎', '說慢一點']],
    ['hello-6', '不好意思，我聽不懂。', 'すみません、わかりません。', 'Sumimasen, wakarimasen.', ['我聽不懂', '聽不懂', '我不懂']],
    ['hello-7', '可以請您寫在這裡嗎？', 'ここに書いていただけますか？', 'Koko ni kaite itadakemasu ka?', ['請寫在這裡', '可以寫下來嗎']],
    ['hello-8', '謝謝您，真的幫了大忙。', 'ありがとうございます。助かりました。', 'Arigatō gozaimasu. Tasukarimashita.', ['謝謝你幫了大忙', '謝謝您的幫忙', '謝謝你的幫忙']]
  ] },
  { k: 'ride', t: '搭車問路', list: [
    ['ride-1', '這班電車有到姬路嗎？', 'この電車は姫路に行きますか？', 'Kono densha wa Himeji ni ikimasu ka?', ['這班車有到姬路嗎', '這班車會到姬路嗎', '這班電車會到姬路嗎', '這台車有到姬路嗎']],
    ['ride-2', '公車幾點來？', 'バスは何時に来ますか？', 'Basu wa nanji ni kimasu ka?', ['公車幾點會來', '巴士幾點來', '公車什麼時候來']],
    ['ride-3', '請問車站在哪裡？', '駅はどこですか？', 'Eki wa doko desu ka?', ['車站在哪裡', '車站在哪', '請問車站怎麼走', '車站怎麼走']],
    ['ride-4', '要在第幾月台搭車？', '何番線に乗ればいいですか？', 'Nanbansen ni noreba ii desu ka?', ['第幾月台', '在第幾月台搭', '要到第幾月台']],
    ['ride-5', '要在哪裡轉車？', 'どこで乗り換えればいいですか？', 'Doko de norikaereba ii desu ka?', ['在哪裡轉車', '要在哪一站轉車', '在哪一站換車']],
    ['ride-6', '從這裡走過去要幾分鐘？', 'ここから歩いて何分くらいですか？', 'Koko kara aruite nanpun kurai desu ka?', ['走路要幾分鐘', '走路要多久', '走過去要多久']],
    ['ride-7', '請載我們到這個地址。', 'この住所までお願いします。', 'Kono jūsho made onegai shimasu.', ['請載我到這個地址', '請到這個地址', '我要到這個地址']],
    ['ride-8', '請問廁所在哪裡？', 'すみません、トイレはどこですか？', 'Sumimasen, toire wa doko desu ka?', ['廁所在哪裡', '廁所在哪', '洗手間在哪裡', '洗手間在哪', '哪裡有廁所', '哪裡有洗手間']]
  ] },
  { k: 'hotel', t: '飯店', list: [
    ['hotel-1', '我有訂房，要辦理入住。', '予約しています。チェックインをお願いします。', 'Yoyaku shite imasu. Chekkuin o onegai shimasu.', ['我要辦理入住', '我要入住', '我要check in', '我要辦入住']],
    ['hotel-2', '可以先寄放行李嗎？', '荷物を預かっていただけますか？', 'Nimotsu o azukatte itadakemasu ka?', ['可以寄放行李嗎', '可以寄行李嗎', '行李可以寄放嗎']],
    ['hotel-3', '可以換高樓層、安靜的房間嗎？', '高い階の、静かな部屋に変えていただけますか？', 'Takai kai no, shizuka na heya ni kaete itadakemasu ka?', ['可以換高樓層的房間嗎', '可以換安靜的房間嗎', '可以給我高樓層安靜的房間嗎']],
    ['hotel-4', '房間的 Wi-Fi 連不上。', '部屋のWi-Fiがつながりません。', 'Heya no Waifai ga tsunagarimasen.', ['wifi連不上', '網路連不上', '房間的網路連不上']],
    ['hotel-5', '可以再給我一條毛巾嗎？', 'タオルをもう一枚いただけますか？', 'Taoru o mō ichimai itadakemasu ka?', ['請再給我一條毛巾', '可以多給我一條毛巾嗎']],
    ['hotel-6', '早餐幾點開始？', '朝食は何時からですか？', 'Chōshoku wa nanji kara desu ka?', ['早餐幾點', '早餐是幾點', '請問早餐幾點開始']],
    ['hotel-7', '暖氣怎麼開？', '暖房の使い方を教えてください。', 'Danbō no tsukaikata o oshiete kudasai.', ['暖氣要怎麼開', '暖氣怎麼用']],
    ['hotel-8', '可以幫我叫計程車嗎？', 'タクシーを呼んでいただけますか？', 'Takushī o yonde itadakemasu ka?', ['請幫我叫計程車', '可以幫我們叫計程車嗎', '請幫我們叫計程車']]
  ] },
  { k: 'food', t: '吃飯', list: [
    ['food-1', '兩位，有位子嗎？', '二人ですが、席はありますか？', 'Futari desu ga, seki wa arimasu ka?', ['兩個人有位子嗎', '我們兩個人有位子嗎', '還有位子嗎']],
    ['food-2', '有中文菜單嗎？', '中国語のメニューはありますか？', 'Chūgokugo no menyū wa arimasu ka?', ['請問有中文菜單嗎', '有沒有中文菜單']],
    ['food-3', '您推薦什麼？', 'おすすめは何ですか？', 'Osusume wa nan desu ka?', ['有什麼推薦的', '推薦什麼', '有什麼推薦', '你推薦什麼']],
    ['food-4', '請給我這個。', 'これをお願いします。', 'Kore o onegai shimasu.', ['我要這個', '我要點這個', '請給我們這個']],
    ['food-5', '這道菜裡面有什麼？', 'この料理には何が入っていますか？', 'Kono ryōri ni wa nani ga haitte imasu ka?', ['這道菜有什麼', '這裡面有什麼', '這個裡面有什麼']],
    ['food-6', '請給我水。', 'お水をください。', 'Omizu o kudasai.', ['我要水', '可以給我水嗎', '請給我們水']],
    ['food-7', '麻煩結帳。', 'お会計をお願いします。', 'Okaikei o onegai shimasu.', ['我要結帳', '結帳', '請結帳', '買單', '我要買單']],
    ['food-8', '很好吃，謝謝招待。', 'とてもおいしかったです。ごちそうさまでした。', 'Totemo oishikatta desu. Gochisōsama deshita.', ['很好吃', '非常好吃', '謝謝招待']]
  ] },
  { k: 'shop', t: '買東西', list: [
    ['shop-1', '這個多少錢？', 'これはいくらですか？', 'Kore wa ikura desu ka?', ['這個多少', '請問這個多少錢', '多少錢']],
    ['shop-2', '可以刷卡嗎？', 'カードは使えますか？', 'Kādo wa tsukaemasu ka?', ['可以用信用卡嗎', '能刷卡嗎', '可以刷信用卡嗎']],
    ['shop-3', '可以免稅嗎？', '免税できますか？', 'Menzei dekimasu ka?', ['這個可以免稅嗎', '有免稅嗎', '可以退稅嗎']],
    ['shop-4', '可以試穿嗎？', '試着してもいいですか？', 'Shichaku shite mo ii desu ka?', ['我可以試穿嗎', '這件可以試穿嗎']],
    ['shop-5', '有別的顏色嗎？', '他の色はありますか？', 'Hoka no iro wa arimasu ka?', ['有其他顏色嗎', '還有別的顏色嗎']],
    ['shop-6', '有大一點的尺寸嗎？', 'もう少し大きいサイズはありますか？', 'Mō sukoshi ōkii saizu wa arimasu ka?', ['有大一點的嗎', '有沒有大一點的']],
    ['shop-7', '請給我袋子。', '袋をください。', 'Fukuro o kudasai.', ['我要袋子', '可以給我袋子嗎', '我要一個袋子']],
    ['shop-8', '我只是看看，謝謝。', '見ているだけです。ありがとうございます。', 'Mite iru dake desu. Arigatō gozaimasu.', ['我只是看看', '我們只是看看', '我看看而已']]
  ] },
  { k: 'onsen', t: '溫泉', list: [
    ['onsen-1', '可以只泡湯、不住宿嗎？', '日帰り入浴はできますか？', 'Higaeri nyūyoku wa dekimasu ka?', ['可以只泡湯嗎', '有日歸溫泉嗎', '不住宿可以泡湯嗎']],
    ['onsen-2', '可以租毛巾嗎？', 'タオルは借りられますか？', 'Taoru wa kariraremasu ka?', ['有租毛巾嗎', '毛巾可以租嗎', '可以借毛巾嗎']],
    ['onsen-3', '女湯在哪裡？', '女性のお風呂はどちらですか？', 'Josei no ofuro wa dochira desu ka?', ['女湯在哪', '請問女湯在哪裡']],
    ['onsen-4', '溫泉開到幾點？', 'お風呂は何時まで入れますか？', 'Ofuro wa nanji made hairemasu ka?', ['浴池開到幾點', '大浴場開到幾點', '可以泡到幾點']],
    ['onsen-5', '有可以包場的浴池嗎？', '貸切風呂はありますか？', 'Kashikiri-buro wa arimasu ka?', ['有私人湯屋嗎', '有包場的溫泉嗎', '有家庭池嗎']],
    ['onsen-6', '置物櫃怎麼用？', 'ロッカーの使い方を教えてください。', 'Rokkā no tsukaikata o oshiete kudasai.', ['置物櫃要怎麼用', '櫃子怎麼用']],
    ['onsen-7', '水溫很燙嗎？', 'お湯は熱いですか？', 'Oyu wa atsui desu ka?', ['水很燙嗎', '水會很燙嗎', '溫泉很燙嗎']],
    ['onsen-8', '這裡可以拍照嗎？', 'ここで写真を撮ってもいいですか？', 'Koko de shashin o totte mo ii desu ka?', ['可以拍照嗎', '我可以拍照嗎', '可以在這裡拍照嗎']]
  ] },
  { k: 'help', t: '緊急', list: [
    ['help-1', '請幫幫我！', '助けてください！', 'Tasukete kudasai!', ['救命', '請幫忙', '請幫我']],
    ['help-2', '請叫救護車。', '救急車を呼んでください。', 'Kyūkyūsha o yonde kudasai.', ['叫救護車', '請幫我叫救護車', '快叫救護車']],
    ['help-3', '我身體不舒服。', '具合が悪いです。', 'Guai ga warui desu.', ['身體不舒服', '我不舒服', '我人不舒服']],
    ['help-4', '這附近有醫院嗎？', 'この近くに病院はありますか？', 'Kono chikaku ni byōin wa arimasu ka?', ['附近有醫院嗎', '哪裡有醫院']],
    ['help-5', '藥局在哪裡？', '薬局はどこですか？', 'Yakkyoku wa doko desu ka?', ['哪裡有藥局', '附近有藥局嗎', '請問藥局在哪裡']],
    ['help-6', '我對這個食物過敏。', 'この食べ物にアレルギーがあります。', 'Kono tabemono ni arerugī ga arimasu.', ['我對這個過敏']],
    ['help-7', '我的錢包不見了。', '財布をなくしました。', 'Saifu o nakushimashita.', ['錢包不見了', '我錢包掉了', '我的錢包掉了']],
    ['help-8', '請幫我報警。', '警察を呼んでください。', 'Keisatsu o yonde kudasai.', ['請叫警察', '叫警察', '請幫我叫警察']]
  ] },
  { k: 'chat', t: '聊天', list: [
    ['chat-1', '您是本地人嗎？', '地元の方ですか？', 'Jimoto no kata desu ka?', ['你是本地人嗎', '你是這裡的人嗎', '您是這裡的人嗎']],
    ['chat-2', '這附近有推薦的店嗎？', 'この辺でおすすめのお店はありますか？', 'Kono hen de osusume no omise wa arimasu ka?', ['附近有推薦的店嗎', '這附近有推薦的餐廳嗎', '附近有什麼推薦的店']],
    ['chat-3', '可以幫我們拍張照嗎？', '写真を撮っていただけますか？', 'Shashin o totte itadakemasu ka?', ['可以幫我拍照嗎', '可以幫我們拍照嗎', '請幫我們拍照']],
    ['chat-4', '我們第一次來這裡。', 'ここに来るのは初めてです。', 'Koko ni kuru no wa hajimete desu.', ['我第一次來這裡', '這是我第一次來', '我們第一次來']],
    ['chat-5', '這裡好漂亮。', 'ここ、とてもきれいですね。', 'Koko, totemo kirei desu ne.', ['這裡很漂亮', '好漂亮', '這裡真漂亮']],
    ['chat-6', '很高興認識您。', 'お会いできてうれしいです。', 'O-ai dekite ureshii desu.', ['很高興認識你', '很高興見到你']],
    ['chat-7', '歡迎來台灣玩。', 'ぜひ台湾にも遊びに来てください。', 'Zehi Taiwan ni mo asobi ni kite kudasai.', ['有空來台灣玩', '請來台灣玩']],
    ['chat-8', '祝您有美好的一天。', 'よい一日をお過ごしください。', 'Yoi ichinichi o osugoshi kudasai.', ['祝你有美好的一天', '祝你今天愉快']]
  ] }
];
