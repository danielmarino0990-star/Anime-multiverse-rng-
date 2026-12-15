import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, Dices, Heart, Search, Sparkles } from "lucide-react";

type Rank = "Common" | "Rare" | "Epic" | "Legendary" | "Mythic";
type Bonus = { type: "income" | "luck"; value: number };
type Character = { id: string; name: string; series: string; rank: Rank; wiki: string; description: string; bonus: Bonus };
type Save = { coins: number; owned: Record<string, number>; pulls: number; team: string[]; lastRegenAt?: number };
type Reveal = Character & { wasOwned: boolean };

const RATES: Record<Rank, number> = { Common: 62, Rare: 25, Epic: 10, Legendary: 2.7, Mythic: 0.3 };
const RANKS: Rank[] = ["Mythic", "Legendary", "Epic", "Rare", "Common"];
const WIKI = (slug: string, title: string) => `https://${slug}.fandom.com/wiki/${encodeURIComponent(title.replaceAll(" ", "_"))}`;
const makeBatch = (prefix: string, series: string, slug: string, names: string[]): Omit<Character, "bonus" | "description">[] => names.map((name,i)=>({id:prefix+"-"+i,name,series,rank:(i<2?"Mythic":i<7?"Legendary":i<15?"Epic":i<23?"Rare":"Common") as Rank,wiki:WIKI(slug,name)}));
const baseRoster: Omit<Character, "bonus" | "description">[] = [
  ...[
    "Monkey D. Luffy","Roronoa Zoro","Nami","Usopp","Sanji","Tony Tony Chopper","Nico Robin","Franky","Brook","Jinbe","Portgas D. Ace","Trafalgar D. Water Law","Shanks","Boa Hancock","Donquixote Doflamingo","Kaido"
  ].map((name,i)=>({id:"op-"+i,name,series:"One Piece",rank:(i<4?"Legendary":i<10?"Epic":i<14?"Rare":"Common") as Rank,wiki:WIKI("onepiece",name)})),
  ...[
    "Naruto Uzumaki","Sasuke Uchiha","Sakura Haruno","Kakashi Hatake","Itachi Uchiha","Madara Uchiha","Hinata Hyuga","Shikamaru Nara","Gaara","Jiraiya","Tsunade","Orochimaru","Minato Namikaze","Obito Uchiha","Rock Lee","Might Guy"
  ].map((name,i)=>({id:"nar-"+i,name,series:"Naruto",rank:(i<5?"Legendary":i<10?"Epic":i<14?"Rare":"Common") as Rank,wiki:WIKI("naruto",name)})),
  ...[
    "Ichigo Kurosaki","Rukia Kuchiki","Orihime Inoue","Uryu Ishida","Yasutora Sado","Renji Abarai","Byakuya Kuchiki","Toshiro Hitsugaya","Kenpachi Zaraki","Sosuke Aizen","Yhwach","Kisuke Urahara"
  ].map((name,i)=>({id:"ble-"+i,name,series:"Bleach",rank:(i<4?"Legendary":i<8?"Epic":i<10?"Rare":"Common") as Rank,wiki:WIKI("bleach",name)})),
  ...[
    "Izuku Midoriya","Katsuki Bakugo","Shoto Todoroki","All Might","Ochaco Uraraka","Tenya Iida","Eijiro Kirishima","Momo Yaoyorozu","Shota Aizawa","Endeavor","Tomura Shigaraki","Dabi","Himiko Toga","All For One","Hawks","Mirko"
  ].map((name,i)=>({id:"mha-"+i,name,series:"My Hero Academia",rank:(i<5?"Legendary":i<10?"Epic":i<14?"Rare":"Common") as Rank,wiki:WIKI("myheroacademia",name)})),
  ...[
    "Eren Yeager","Mikasa Ackerman","Armin Arlert","Levi Ackerman","Erwin Smith","Hange Zoe","Jean Kirstein","Sasha Blouse","Reiner Braun","Annie Leonhart","Historia Reiss","Zeke Yeager"
  ].map((name,i)=>({id:"aot-"+i,name,series:"Attack on Titan",rank:(i<4?"Legendary":i<8?"Epic":i<10?"Rare":"Common") as Rank,wiki:WIKI("attackontitan",name)})),
  ...[
    "Yuji Itadori","Megumi Fushiguro","Nobara Kugisaki","Satoru Gojo","Ryomen Sukuna","Yuta Okkotsu","Maki Zenin","Toge Inumaki","Kento Nanami","Suguru Geto","Mahito","Aoi Todo"
  ].map((name,i)=>({id:"jjk-"+i,name,series:"Jujutsu Kaisen",rank:(i<4?"Legendary":i<8?"Epic":i<10?"Rare":"Common") as Rank,wiki:WIKI("jujutsu-kaisen",name)})),
  ...[
    "Light Yagami","L Lawliet","Misa Amane","Near","Mello","Ryuk","Teru Mikami","Rem"
  ].map((name,i)=>({id:"dn-"+i,name,series:"Death Note",rank:(i<3?"Legendary":i<6?"Epic":"Rare") as Rank,wiki:WIKI("deathnote",name)})),
  ...[
    "Ken Kaneki","Touka Kirishima","Rize Kamishiro","Juuzou Suzuya","Kishou Arima","Eto Yoshimura","Hideyoshi Nagachika","Koutarou Amon"
  ].map((name,i)=>({id:"tg-"+i,name,series:"Tokyo Ghoul",rank:(i<3?"Legendary":i<6?"Epic":"Rare") as Rank,wiki:WIKI("tokyoghoul",name)})),
  ...[
    "Natsu Dragneel","Lucy Heartfilia","Erza Scarlet","Gray Fullbuster","Wendy Marvell","Happy","Gajeel Redfox","Jellal Fernandes","Mavis Vermillion","Zeref Dragneel"
  ].map((name,i)=>({id:"ft-"+i,name,series:"Fairy Tail",rank:(i<4?"Legendary":i<7?"Epic":"Rare") as Rank,wiki:WIKI("fairytail",name)})),
  ...[
    "Gon Freecss","Killua Zoldyck","Kurapika","Leorio Paradinight","Hisoka Morow","Chrollo Lucilfer","Meruem","Biscuit Krueger","Isaac Netero","Neferpitou"
  ].map((name,i)=>({id:"hxh-"+i,name,series:"Hunter x Hunter",rank:(i<4?"Legendary":i<7?"Epic":"Rare") as Rank,wiki:WIKI("hunterxhunter",name)})),
  ...makeBatch("db","Dragon Ball","dragonball",["Goku","Vegeta","Gohan","Piccolo","Krillin","Bulma","Chi-Chi","Trunks","Goten","Frieza","Cell","Majin Buu","Android 17","Android 18","Beerus","Whis","Broly","Bardock","Raditz","Nappa","Tien Shinhan","Yamcha","Master Roshi","King Piccolo","Launch","Videl","Pan","Jiren","Hit","Goku Black","Zamasu","Android 16","Future Gohan","Cabba","Caulifla","Kale","Gogeta","Vegito","King Kai","Dende"]),
  ...makeBatch("ds","Demon Slayer","kimetsu-no-yaiba",["Tanjiro Kamado","Nezuko Kamado","Zenitsu Agatsuma","Inosuke Hashibira","Kanao Tsuyuri","Genya Shinazugawa","Giyu Tomioka","Shinobu Kocho","Kyojuro Rengoku","Tengen Uzui","Mitsuri Kanroji","Muichiro Tokito","Obanai Iguro","Sanemi Shinazugawa","Gyomei Himejima","Kagaya Ubuyashiki","Muzan Kibutsuji","Kokushibo","Doma","Akaza","Hantengu","Gyokko","Gyutaro","Daki","Rui","Enmu","Yoriichi Tsugikuni","Kanae Kocho","Aoi Kanzaki","Hotaru Haganezuka","Tamayo","Yushiro","Sakonji Urokodaki","Jigoro Kuwajima","Kaigaku","Kiriya Ubuyashiki","Amane Ubuyashiki","Murata","Senjuro Rengoku","Hinatsuru","Makio","Suma","Chachamaru","Kotetsu"]),
  ...makeBatch("eva","Neon Genesis Evangelion","evangelion",["Shinji Ikari","Rei Ayanami","Asuka Langley Soryu","Asuka Shikinami Langley","Misato Katsuragi","Kaworu Nagisa","Gendo Ikari","Ritsuko Akagi","Ryoji Kaji","Toji Suzuhara","Kensuke Aida","Hikari Horaki","Maya Ibuki","Makoto Hyuga","Shigeru Aoba","Kozo Fuyutsuki","Yui Ikari","Naoko Akagi","Keel Lorenz","Pen Pen","Mari Makinami Illustrious","Kyoko Zeppelin Soryu","Sachiel","Ramiel","Lilith","Adam","Sakura Suzuhara"]),
  ...makeBatch("kaguya","Kaguya-sama: Love Is War","kaguyasama-wa-kokurasetai",["Kaguya Shinomiya","Miyuki Shirogane","Chika Fujiwara","Yu Ishigami","Miko Iino","Ai Hayasaka","Kei Shirogane","Kobachi Osaragi","Nagisa Kashiwagi","Tsubasa Tanuma","Maki Shijo","Papagane","Un'yo Shinomiya","Oko Shinomiya","Karen Kino","Erika Kose"]),
  ...makeBatch("hori","Horimiya","horimiya",["Kyouko Hori","Izumi Miyamura","Yuki Yoshikawa","Tooru Ishikawa","Shuu Iura","Kakeru Sengoku","Remi Ayasaki","Sakura Kouno","Akane Yanagi","Honoka Sawada","Kouichi Shindou","Souta Hori","Kyousuke Hori","Yuriko Hori","Motoko Iura","Chika Ichijou","Makio Tanihara","Aoi Kitahara","Iori Miyamura","Reiko Terajima","Shin Yasuda","Yuuna Okuyama","Taiki Mizouchi","Ichirou Watabe"]),
  ...makeBatch("toradora","Toradora!","tora-dora",["Taiga Aisaka","Ryuuji Takasu","Minori Kushieda","Yuusaku Kitamura","Ami Kawashima","Yasuko Takasu","Yuri Koigakubo","Sumire Kanou","Inko","Maya Kihara","Kouji Haruta","Hisamitsu Noto","Nanako Kashii","Sakura Kanou","Sena Hamada","Kuroma","Rikurou Aisaka","Yuriko Mitsui","Kouta Tomiie","Yuu Aisaka","Seiji Takasu","Sonoko Takasu"]),
  ...makeBatch("fruits","Fruits Basket","fruitsbasket",["Tohru Honda","Yuki Sohma","Kyo Sohma","Shigure Sohma","Akito Sohma","Momiji Sohma","Hatsuharu Sohma","Kisa Sohma","Hiro Sohma","Ritsu Sohma","Ayame Sohma","Hatori Sohma","Kureno Sohma","Kagura Sohma","Rin Sohma","Arisa Uotani","Saki Hanajima","Kyoko Honda","Kazuma Sohma","Machi Kuragi","Mina Sohma","Ren Sohma","Mitsuru"]),
...makeBatch("dress","My Dress-Up Darling","sono-bisque-doll-wa-koi-wo-suru",["Wakana Gojo","Marin Kitagawa","Sajuna Inui","Shinju Inui","Kaoru Gojo","Nowa Sugaya","Chitose Amano","Miori Gojo"]),
  ...makeBatch("ylia","Your Lie in April","shigatsu-wa-kimi-no-uso",["Kosei Arima","Kaori Miyazono","Tsubaki Sawabe","Ryota Watari","Emi Igawa","Takeshi Aiza","Hiroko Seto","Saki Arima"]),
  ...makeBatch("clannad","Clannad","clannad",["Tomoya Okazaki","Nagisa Furukawa","Kyou Fujibayashi","Ryou Fujibayashi","Kotomi Ichinose","Tomoyo Sakagami","Youhei Sunohara","Fuko Ibuki","Yukine Miyazawa","Akio Furukawa","Sanae Furukawa","Ushio Okazaki"]),
  ...makeBatch("quint","The Quintessential Quintuplets","5toubun-no-hanayome",["Futaro Uesugi","Ichika Nakano","Nino Nakano","Miku Nakano","Yotsuba Nakano","Itsuki Nakano","Raiha Uesugi","Maruo Nakano","Isanari Uesugi","Rena Nakano"]),
  ...makeBatch("komi","Komi Can't Communicate","komi-san-wa-komyushou-desu",["Shoko Komi","Hitohito Tadano","Najimi Osana","Ren Yamai","Himiko Agari","Omoharu Nakanaka","Makeru Yadano","Otori Kaede","Chushaku Katai","Shisuto Naruse","Shigeo Chiarai","Hitomi Tadano"]),
  ...makeBatch("maid","Maid Sama!","kaichou-wa-maid-sama",["Misaki Ayuzawa","Takumi Usui","Hinata Shintani","Aoi Hyodo","Soutarou Kanou","Sakura Hanazono","Shizuko Kaga","Satsuki Hyodo"]),
  ...makeBatch("ao","Ao Haru Ride","ao-haru-ride",["Futaba Yoshioka","Kou Mabuchi","Yuri Makita","Shuko Murao","Aya Kominato","Toma Kikuchi","Yoichi Tanaka","Yui Narumi"]),
  ...makeBatch("lovely","Lovely Complex","love-com",["Risa Koizumi","Atsushi Otani","Nobuko Ishihara","Heikichi Nakao","Chiharu Tanaka","Ryoji Suzuki","Kuniumi Maitake","Seiko Kotobuki"]),
  ...makeBatch("nana","Nana","nana",["Nana Osaki","Nana Komatsu","Ren Honjo","Takumi Ichinose","Nobuo Terashima","Shinichi Okazaki","Reira Serizawa","Yasushi Takagi"]),
  ...makeBatch("wota","Wotakoi: Love Is Hard for Otaku","wotaku-ni-koi-wa-muzukashii",["Narumi Momose","Hirotaka Nifuji","Hanako Koyanagi","Taro Kabakura","Naoya Nifuji","Ko Sakuragi","Mitsuki","Sakuragi's Friend"]),
  ...makeBatch("rascal","Rascal Does Not Dream","seishun-buta-yarou",["Sakuta Azusagawa","Mai Sakurajima","Tomoe Koga","Rio Futaba","Nodoka Toyohama","Shoko Makinohara","Kaede Azusagawa","Uzuki Hirokawa","Ikumi Akagi"]),
  ...makeBatch("insom","Insomniacs After School","kimi-wa-houkago-insomnia",["Ganta Nakami","Isaki Magari","Yui Shiromaru","Kanami Anamizu","Motoko Kanikawa","Tao Ukegawa","Mina Nono","Rui Haida"]),
  ...makeBatch("skip","Skip and Loafer","skip-to-loafer",["Mitsumi Iwakura","Sousuke Shima","Mika Egashira","Yuzuki Murashige","Makoto Kurume","Kanechika","Nao","Mukasa"]),
  ...makeBatch("sign","A Sign of Affection","yubisaki-to-renren",["Yuki Itose","Itsuomi Nagi","Oushi Ashioki","Rin Fujishiro","Kyouya Nagi","Emma Nakazono","Shin Iryu","Madoka"]),
  ...makeBatch("bloom","Bloom Into You","bloom-into-you",["Yuu Koito","Touko Nanami","Sayaka Saeki","Seiji Maki","Koyomi Kanou","Akari Hyuuga","Riko Hakozaki","Miyako Kodama"]),
  ...makeBatch("given","Given","given",["Mafuyu Sato","Ritsuka Uenoyama","Haruki Nakayama","Akihiko Kaji","Ugetsu Murata","Hiiragi Kashima","Shizusumi Yagi","Yayoi Uenoyama"]),
  ...makeBatch("danger","The Dangers in My Heart","boku-no-kokoro-no-yabai-yatsu",["Kyotaro Ichikawa","Anna Yamada","Kana Ichikawa","Moeko Sekine","Chihiro Kobayashi","Serina Yoshida","Honoka Hara","Nigorikawa"]),
  ...makeBatch("yona","Yona of the Dawn","akatsuki-no-yona",["Yona","Son Hak","Soo-won","Kija","Shin-ah","Jae-ha","Zeno","Yoon","Kang Su-jin","Lili"]),
  ...makeBatch("chainsaw","Chainsaw Man","chainsaw-man",["Denji","Power","Aki Hayakawa","Makima","Himeno","Kobeni Higashiyama","Kishibe","Reze","Asa Mitaka","Yoru","Hirofumi Yoshida","Angel Devil","Beam","Quanxi"]),
  ...makeBatch("spy","Spy x Family","spy-x-family",["Loid Forger","Yor Forger","Anya Forger","Bond Forger","Damian Desmond","Becky Blackbell","Franky Franklin","Fiona Frost","Sylvia Sherwood","Henry Henderson","Donovan Desmond","Yuri Briar"]),
  ...makeBatch("blackclover","Black Clover","blackclover",["Asta","Yuno","Noelle Silva","Yami Sukehiro","Mimosa Vermillion","Luck Voltia","Magna Swing","Finral Roulacase","Vanessa Enoteca","Charmy Pappitson","Gauche Adlai","Nacht Faust","Julius Novachrono","Mereoleona Vermillion"]),
  ...makeBatch("opm","One-Punch Man","onepunchman",["Saitama","Genos","Tatsumaki","Fubuki","Garou","King","Mumen Rider","Speed-o'-Sound Sonic","Bang","Atomic Samurai","Child Emperor","Metal Bat","Boros","Psykos"]),
  ...makeBatch("bluelock","Blue Lock","blue-lock",["Yoichi Isagi","Meguru Bachira","Rin Itoshi","Seishiro Nagi","Reo Mikage","Hyoma Chigiri","Shoei Barou","Rensuke Kunigami","Jinpachi Ego","Sae Itoshi","Oliver Aiku","Ryusei Shidou"]),
  ...makeBatch("haikyu","Haikyuu!!","haikyuu",["Shoyo Hinata","Tobio Kageyama","Daichi Sawamura","Koshi Sugawara","Asahi Azumane","Yu Nishinoya","Ryunosuke Tanaka","Kei Tsukishima","Tadashi Yamaguchi","Toru Oikawa","Hajime Iwaizumi","Kenma Kozume","Tetsuro Kuroo","Kotaro Bokuto"]),
  ...makeBatch("drstone","Dr. Stone","dr-stone",["Senku Ishigami","Taiju Oki","Yuzuriha Ogawa","Chrome","Kohaku","Gen Asagiri","Tsukasa Shishio","Suika","Kinro","Ginro","Ryusui Nanami","Ukyo Saionji"]),
  ...makeBatch("fma","Fullmetal Alchemist","fullmetal-alchemist",["Edward Elric","Alphonse Elric","Winry Rockbell","Roy Mustang","Riza Hawkeye","Maes Hughes","Scar","King Bradley","Alex Louis Armstrong","Izumi Curtis","Ling Yao","Greed","Envy","Lust"]),
  ...makeBatch("vinland","Vinland Saga","vinland-saga",["Thorfinn","Askeladd","Canute","Thors","Thorkell","Einar","Leif Erikson","Gudrid","Hild","Floki"]),
  ...makeBatch("mob","Mob Psycho 100","mob-psycho-100",["Shigeo Kageyama","Arataka Reigen","Ritsu Kageyama","Teruki Hanazawa","Dimple","Tome Kurata","Musashi Goda","Sho Suzuki","Toichiro Suzuki","Tsubomi Takane"]),
  ...makeBatch("dandadan","Dandadan","dandadan",["Momo Ayase","Ken Takakura (Okarun)","Aira Shiratori","Jin Enjoji (Jiji)","Seiko Ayase","Turbo Granny","Vamola","Evil Eye","Kinta Sakata","Rokuro Serpo"]),
  ...makeBatch("frieren","Frieren: Beyond Journey's End","sousou-no-frieren",["Frieren","Himmel","Fern","Stark","Heiter","Eisen","Sein","Übel","Land","Denken","Serie","Aura"]),
  ...makeBatch("nar2","Naruto","naruto",["Kiba Inuzuka","Shino Aburame","Ino Yamanaka","Choji Akimichi","Asuma Sarutobi","Kurenai Yuhi","Kankuro","Temari","Chiyo","Sasori","Deidara","Kisame Hoshigaki","Hidan","Kakuzu","Konan","Nagato","Yahiko","Zabuza Momochi","Haku","Anko Mitarashi","Iruka Umino","Sai","Yamato","Karin","Suigetsu Hozuki","Jugo","Shisui Uchiha","Danzo Shimura","Hanabi Hyuga","Neji Hyuga","Tenten","Shizune","Kushina Uzumaki","Fugaku Uchiha","Mikoto Uchiha","Killer B","Onoki","Mei Terumi","Darui","Momoshiki Otsutsuki","Kawaki","Boruto Uzumaki","Sarada Uchiha","Mitsuki","Himawari Uzumaki"]),
  ...makeBatch("op2","One Piece","onepiece",["Nefertari Vivi","Sabo","Marco","Eustass Kid","Killer","Basil Hawkins","X Drake","Jewelry Bonney","Capone Bege","Scratchmen Apoo","Urouge","Bepo","Silvers Rayleigh","Kozuki Oden","Yamato","Charlotte Katakuri","Charlotte Linlin","King","Queen","Jack","Perona","Gecko Moria","Crocodile","Enel","Rob Lucci","Kaku","Kalifa","Jabra","Sengoku","Monkey D. Garp","Koby","Helmeppo","Smoker","Tashigi","Fujitora","Kizaru","Akainu","Aokiji","Bartolomeo","Cavendish","Rebecca","Kyros","Shirahoshi","Bon Clay","Ivankov","Benn Beckman","Lucky Roux","Yasopp"]),
  ...makeBatch("mha2","My Hero Academia","myheroacademia",["Mezo Shoji","Fumikage Tokoyami","Kyoka Jiro","Denki Kaminari","Mina Ashido","Hanta Sero","Mashirao Ojiro","Rikido Sato","Koji Koda","Yuga Aoyama","Toru Hagakure","Minoru Mineta","Tsuyu Asui","Neito Monoma","Itsuka Kendo","Tetsutetsu Tetsutetsu","Mirio Togata","Tamaki Amajiki","Nejire Hado","Sir Nighteye","Fat Gum","Best Jeanist","Edgeshot","Present Mic","Midnight","Gran Torino","Lady Nagant","Overhaul","Twice","Mr. Compress","Spinner","Kurogiri","Stain","Gentle Criminal","La Brava","Star and Stripe"]),
  ...makeBatch("ble2","Bleach","bleach",["Yoruichi Shihoin","Rangiku Matsumoto","Shunsui Kyoraku","Jushiro Ukitake","Soi Fon","Mayuri Kurotsuchi","Retsu Unohana","Shinji Hirako","Kensei Muguruma","Rojuro Otoribashi","Lisa Yadomaru","Hiyori Sarugaki","Love Aikawa","Hachigen Ushoda","Mashiro Kuna","Isshin Kurosaki","Masaki Kurosaki","Grimmjow Jaegerjaquez","Ulquiorra Cifer","Nelliel Tu Odelschwanck","Nnoitra Gilga","Tier Harribel","Coyote Starrk","Barragan Luisenbarn","Szayelaporro Granz","Aaroniero Arruruerie","Yammy Llargo","Bambietta Basterbine","Bazz-B","Askin Nakk Le Vaar","Jugram Haschwalth","Gerard Valkyrie","Pernida Parnkgjas","Giselle Gewelle","Riruka Dokugamine","Kugo Ginjo","Tsukishima Shukuro"]),
  ...makeBatch("jjk2","Jujutsu Kaisen","jujutsu-kaisen",["Panda","Kasumi Miwa","Mai Zenin","Noritoshi Kamo","Momo Nishimiya","Kokichi Muta","Yoshinobu Gakuganji","Utahime Iori","Shoko Ieiri","Masamichi Yaga","Mei Mei","Ui Ui","Choso","Eso","Kechizu","Jogo","Hanami","Dagon","Uraume","Kenjaku","Takuma Ino","Naobito Zenin","Naoya Zenin","Toji Fushiguro","Hajime Kashimo","Kinji Hakari","Kirara Hoshi","Hiromi Higuruma","Fumihiko Takaba","Ryu Ishigori","Yuki Tsukumo","Tengen"]),
  ...makeBatch("aot2","Attack on Titan","attackontitan",["Connie Springer","Floch Forster","Ymir","Marcel Galliard","Porco Galliard","Pieck Finger","Bertholdt Hoover","Marco Bott","Miche Zacharius","Moblit Berner","Petra Ral","Oluo Bozado","Eld Jinn","Gunther Schultz","Daz","Samuel Linke-Jackson","Keith Shadis","Dot Pixis","Nile Dok","Theo Magath","Willy Tybur","Lara Tybur","Gabi Braun","Falco Grice","Onyankopon","Yelena","Niccolo","Louise","Kenny Ackerman","Rod Reiss","Frieda Reiss"]),
  ...makeBatch("hxh2","Hunter x Hunter","hunterxhunter",["Mito Freecss","Kite","Ging Freecss","Pariston Hill","Cheadle Yorkshire","Botobai Gigante","Illumi Zoldyck","Silva Zoldyck","Zeno Zoldyck","Kikyo Zoldyck","Milluki Zoldyck","Alluka Zoldyck","Kalluto Zoldyck","Shalnark","Machi Komacine","Nobunaga Hazama","Feitan Portor","Phinks Magcub","Franklin Bordeau","Bonolenov Ndongo","Kortopi","Pakunoda","Uvogin","Shizuku Murasaki","Knov","Morel Mackernasey","Knuckle Bine","Shoot McMahon","Palm Siberia","Ikalgo","Welfin","Komugi","Shaiapouf","Menthuthuyoupi","Colt","Canary","Zushi","Wing","Basho"]),
  ...makeBatch("hyak","The 100 Girlfriends Who Really, Really, Really, Really, Really Love You","100kanojo",["Hakari Hanazono","Karane Inda","Shizuka Yoshimoto","Nano Eiai","Kusuri Yakuzen","Hahari Hanazono","Kurumi Haraga","Mei Meido","Iku Sutou","Mimimi Utsukushisugi","Meme Kakure","Chiyo Iin","Nadeshiko Yamato","Yamame Yasashiki","Momiji Momi","Yaku Yakuzen","Kishika Torotoro","Aashii Kedarui","Uto Nakaji","Mai Meido","Momoha Bonnouji","Rin Baio","Suu Hifumi","Eira Kaho","Tama Nekonari","Himeka Saiki","Matsuri Dei","Shiina Usami","Meru Zetsubouda","Saki Tomogara","Nemu Nemui","Hasuha Hasu","Kimari Morikita","Eru Futate","Chiyu Jiai","Kogoe Mishiro","Rana Fushida","Suimu Nuremi"]),
  ...makeBatch("hyaklead","The 100 Girlfriends Who Really, Really, Really, Really, Really Love You","100kanojo",["Rentarou Aijou"]),
  ...makeBatch("jojo1","JoJo's Bizarre Adventure","jojo",["Jonathan Joestar","Dio Brando","Robert E. O. Speedwagon","Will Anthonio Zeppeli","Erina Pendleton","Joseph Joestar","Caesar Anthonio Zeppeli","Lisa Lisa","Rudol von Stroheim","Suzi Q","Jotaro Kujo","Joseph Joestar","Muhammad Avdol","Noriaki Kakyoin","Jean Pierre Polnareff","Iggy","Hol Horse","Enya the Hag","DIO","Josuke Higashikata","Okuyasu Nijimura","Koichi Hirose","Rohan Kishibe","Yukako Yamagishi","Shigekiyo Yangu","Reimi Sugimoto","Yoshikage Kira","Giorno Giovanna","Bruno Bucciarati","Leone Abbacchio","Guido Mista","Narancia Ghirga","Pannacotta Fugo","Trish Una","Diavolo","Jolyne Cujoh","Ermes Costello","Foo Fighters","Weather Report","Narciso Anasui","Emporio Alnino","Enrico Pucci","Johnny Joestar","Gyro Zeppeli","Diego Brando","Lucy Steel","Funny Valentine","Josuke Higashikata (Part 8)","Yasuho Hirose","Rai Mamezuku","Jobin Higashikata","Tooru","Jodio Joestar","Dragona Joestar","Paco Lovelantes","Usagi Alohaoe","Rohan Kishibe"]),
  ...makeBatch("doro","Dorohedoro","dorohedoro",["Caiman","Nikaido","Shin","Noi","En","Ebisu","Fujita","Kikurage","Kasukabe","Chota","Risu","Dokuga","Tetsujo","Turkey","Aikawa","Kawajiri"]),
  ...makeBatch("golden","Golden Kamuy","golden-kamuy",["Saichi Sugimoto","Asirpa","Yoshitake Shiraishi","Hyakunosuke Ogata","Tokushiro Tsurumi","Genjiro Tanigaki","Shinpachi Nagakura","Toshizo Hijikata","Kiroranke","Inkarmat","Koito Otonoshin","Hajime Tsukishima","Tatsuma Ushiyama","Boutarou the Pirate","Kikuta Mokutarou"]),
  ...makeBatch("souleater","Soul Eater","souleater",["Maka Albarn","Soul Eater Evans","Black Star","Tsubaki Nakatsukasa","Death the Kid","Liz Thompson","Patty Thompson","Shinigami","Franken Stein","Medusa Gorgon","Crona","Mifune","Arachne Gorgon","Marie Mjolnir","Justin Law","Sid Barrett"]),
  ...makeBatch("gintama","Gintama","gintama",["Gintoki Sakata","Shinpachi Shimura","Kagura","Tae Shimura","Shinsuke Takasugi","Kotaro Katsura","Elizabeth","Kondo Isao","Toshiro Hijikata","Sougo Okita","Sagaru Yamazaki","Ayame Sarutobi","Tsukuyo","Hasegawa Taizou","Otose","Kyuubei Yagyuu","Kamui","Hedoro","Sakamoto Tatsuma","Nobume Imai"]),
  ...makeBatch("hellsing","Hellsing","hellsing",["Alucard","Seras Victoria","Integra Hellsing","Alexander Anderson","Walter C. Dornez","Pip Bernadotte","The Captain","Enrico Maxwell","The Major","Schrodinger","Luke Valentine","Jan Valentine","Zorin Blitz","Tubalcain Alhambra"]),
  ...makeBatch("edgerunners","Cyberpunk: Edgerunners","cyberpunk-edgerunners",["David Martinez","Lucy Kushinada","Rebecca","Maine","Dorio","Kiwi","Pilar","Falco","Gloria Martinez","Faraday","Sasha Yakovleva"]),
  ...makeBatch("ngnl","No Game No Life","no-game-no-life",["Sora","Shiro","Stephanie Dola","Jibril","Feel Nilvalen","Izuna Hatsuse","Tet","Chlammy Zell","Miko","Plum"]),
  ...makeBatch("prisonschool","Prison School","prison-school",["Kiyoshi Fujino","Takehito Morokuzu","Shingo Wakamoto","Joji Nezu","Reiji Ando","Mari Kurihara","Meiko Shiraki","Hana Midorikawa","Chiyo Kurihara","Kate Takenomiya"]),
  ...makeBatch("assclass","Assassination Classroom","ansatsu-kyoushitsu",["Koro-sensei","Nagisa Shiota","Karma Akabane","Kaede Kayano","Irina Jelavic","Tadaomi Karasuma","Terasaka","Rio Nakamura","Yuma Isogai","Manami Okuda","Gakushu Asano","Itona Horibe","Ritsu","Aguri Yukimura"]),
  ...makeBatch("nagatoro","Don't Toy with Me, Miss Nagatoro","ijiranaide-nagatoro-san",["Hayase Nagatoro","Naoto Hachioji","Maki Gamou","Yoshi","Sakura","Sana Sunomiya","Orihara","Misaki Nagatoro"]),
  ...makeBatch("uzaki","Uzaki-chan Wants to Hang Out!","uzaki-chan-wa-asobitai",["Hana Uzaki","Shinichi Sakurai","Ami Asai","Itsuhito Sakaki","Tsuki Uzaki","Fujio Uzaki","Yanagi Uzaki","Kiri Uzaki"]),
  ...makeBatch("married","More Than a Married Couple, But Not Lovers","fuufu-ijou-koibito-miman",["Jiro Yakuin","Akari Watanabe","Shiori Sakurazaka","Minami Tenjin","Sachi Takamiya","Natsumi Ohashi","Mei Hamano","Sadaharu Kamo"]),
  ...makeBatch("alya","Alya Sometimes Hides Her Feelings in Russian","tokidoki-bosotto-roshia-go-de-dereru-tonari-no-alya-san",["Alisa Mikhailovna Kujou","Masachika Kuze","Yuki Suou","Mariya Mikhailovna Kujou","Ayano Kimishima","Takeshi Maruyama","Hikaru Kiyomiya","Chisaki Sarashina"]),
  ...makeBatch("fragrant","The Fragrant Flower Blooms with Dignity","kaoru-hana-wa-rin-to-saku",["Rintaro Tsumugi","Kaoruko Waguri","Shohei Usami","Saku Natsusawa","Ayato Yorita","Subaru Hoshina","Madoka Yuzuhara","Satsuki Tsumugi"]),
  ...makeBatch("sakamoto","Sakamoto Days","sakamoto-days",["Taro Sakamoto","Shin Asakura","Lu Shaotang","Aoi Sakamoto","Hana Sakamoto","Heisuke Mashimo","Yoichi Nagumo","Shishiba","Osaragi","Hyo","Takamura","Gaku","Uzuki","Kindaka","Akira Akao","Kashima"]),
  ...makeBatch("promised","The Promised Neverland","yakusoku-no-neverland",["Emma","Norman","Ray","Isabella","Sister Krone","Don","Gilda","Phil","Peter Ratri","Sonju","Mujika","Yugo","Lucas","Zazie"]),
  ...makeBatch("beastars","Beastars","beastars",["Legoshi","Haru","Louis","Juno","Jack","Bill","Gohin","Pina","Riz","Tem","Dolph","Els","Free","Ibuki"]),
  ...makeBatch("callnight","Call of the Night","yofukashi-no-uta",["Ko Yamori","Nazuna Nanakusa","Akira Asai","Seri Kikyo","Niko Hirata","Midori Kohakobe","Mahiru Seki","Anko Uguisu","Kiyosumi Shirakawa","Kabura Honda"]),
  ...makeBatch("bocchi","Bocchi the Rock!","bocchi-the-rock",["Hitori Gotoh","Nijika Ijichi","Ryo Yamada","Ikuyo Kita","Seika Ijichi","Kikuri Hiroi","PA-san","Futari Gotoh"]),
  ...makeBatch("sao","Sword Art Online","sword-art-online",["Kirito","Asuna","Sinon","Leafa","Yui","Klein","Agil","Lisbeth","Silica","Eugeo","Alice Zuberg","Yuuki Konno","Kikuoka Seijirou","Administrator","Heathcliff","Argo","Ronye Arabel","Tiese Shtolienen"]),
  ...makeBatch("urusei","Urusei Yatsura","urusei-yatsura",["Lum","Ataru Moroboshi","Shinobu Miyake","Shutaro Mendo","Cherry","Sakura","Ran","Benten","Oyuki","Ten","Ryunosuke Fujinami","Ryunosuke's Father","Kurama","Rei","Tobimaro Mizunokoji"]),
  ...makeBatch("ghibli-spirited","Spirited Away","spirited-away",["Chihiro Ogino","Haku","Yubaba","Zeniba","Lin","Kamaji","No-Face","Boh"]),
  ...makeBatch("ghibli-totoro","My Neighbor Totoro","my-neighbor-totoro",["Satsuki Kusakabe","Mei Kusakabe","Tatsuo Kusakabe","Yasuko Kusakabe","Totoro","Catbus","Granny"]),
  ...makeBatch("ghibli-mononoke","Princess Mononoke","princess-mononoke",["Ashitaka","San","Lady Eboshi","Jigo","Moro","Okkoto","Kohroku","Toki"]),
  ...makeBatch("ghibli-howls","Howl's Moving Castle","howls-moving-castle",["Sophie Hatter","Howl Jenkins Pendragon","Calcifer","Markl","Witch of the Waste","Madame Suliman","Lettie Hatter"]),
  ...makeBatch("ghibli-kiki","Kiki's Delivery Service","kikis-delivery-service",["Kiki","Jiji","Tombo","Osono","Ursula","Kokiri","Fukuo"]),
  ...makeBatch("ghibli-nausicaa","Nausicaä of the Valley of the Wind","nausicaa-of-the-valley-of-the-wind",["Nausicaä","Lord Yupa","Kushana","Asbel","Mito","Obaba","Teto"]),
  ...makeBatch("ghibli-ponyo","Ponyo","ponyo",["Ponyo","Sosuke","Lisa","Koichi","Fujimoto","Gran Mamare"]),
  ...makeBatch("ghibli-laputa","Castle in the Sky","castle-in-the-sky",["Sheeta","Pazu","Dola","Muska","Uncle Pom","Louis","Charles","Henri"]),
  ...makeBatch("monogatari","Monogatari Series","bakemonogatari",["Koyomi Araragi","Hitagi Senjougahara","Mayoi Hachikuji","Suruga Kanbaru","Nadeko Sengoku","Tsubasa Hanekawa","Shinobu Oshino","Karen Araragi","Tsukihi Araragi","Meme Oshino","Deishuu Kaiki","Yotsugi Ononoki","Ougi Oshino","Izuko Gaen","Sodachi Oikura","Kagenui Yozuru"]),
  ...makeBatch("rezero","Re:Zero − Starting Life in Another World","rezero",["Subaru Natsuki","Emilia","Rem","Ram","Beatrice","Roswaal L. Mathers","Puck","Crusch Karsten","Felix Argyle","Wilhelm van Astrea","Priscilla Barielle","Anastasia Hoshin","Julius Juukulius","Reinhard van Astrea","Petelgeuse Romanée-Conti","Echidna"]),
  ...makeBatch("fate","Fate Series","typemoon",["Artoria Pendragon","Shirou Emiya","Rin Tohsaka","Sakura Matou","Archer (EMIYA)","Saber Alter","Illyasviel von Einzbern","Gilgamesh","Kirei Kotomine","Kayneth El-Melloi Archibald","Waver Velvet","Iskandar","Lancer (Cu Chulainn)","Karna","Astolfo","Jeanne d'Arc"]),
  ...makeBatch("steins","Steins;Gate","steinsgate",["Rintaro Okabe","Kurisu Makise","Mayuri Shiina","Itaru Hashida","Suzuha Amane","Ruka Urushibara","Faris NyanNyan","Moeka Kiryu","Yukitaka Akiha","Nae Tennouji","Yugo Tennouji","Maho Hiyajo"]),
  ...makeBatch("codegeass","Code Geass","codegeass",["Lelouch Lamperouge","Suzaku Kururugi","C.C.","Kallen Stadtfeld","Nunnally Lamperouge","Shirley Fenette","Milly Ashford","Rivalz Cardemonde","Euphemia li Britannia","Cornelia li Britannia","Schneizel el Britannia","Jeremiah Gottwald","Rolo Lamperouge","V.V."]),
  ...makeBatch("gurren","Gurren Lagann","gurrenlagann",["Simon","Kamina","Yoko Littner","Nia Teppelin","Viral","Lordgenome","Boota","Rossiu Adai","Kitt an","Dayakka"]),
  ...makeBatch("durarara","Durarara!!","durarara",["Mikado Ryuugamine","Masaomi Kida","Anri Sonohara","Izaya Orihara","Shizuo Heiwajima","Celty Sturluson","Shinra Kishitani","Kyohei Kadota","Erika Karisawa","Walker Yumasaki","Simon Brezhnev","Namie Yagiri"]),
  ...makeBatch("blacklagoon","Black Lagoon","blacklagoon",["Rokuro Okajima","Revy","Dutch","Benny","Balalaika","Boris","Roberta","Eda","Shenhua","Lotton the Wizard"]),
  ...makeBatch("trigun","Trigun","trigun",["Vash the Stampede","Nicholas D. Wolfwood","Meryl Stryfe","Milly Thompson","Millions Knives","Legato Bluesummers","Zazie the Beast","Chapel the Evergreen","Livio the Double Fang"]),
  ...makeBatch("monster","Monster","monster",["Kenzo Tenma","Johan Liebert","Nina Fortner","Heinrich Lunge","Dieter","Eva Heinemann","Rudy Gillen","Wolfgang Grimmer","Roberto","Dr. Reichwein"]),
  ...makeBatch("higurashi","Higurashi When They Cry","higurashi",["Keiichi Maebara","Rena Ryugu","Mion Sonozaki","Shion Sonozaki","Rika Furude","Satoko Hojo","Hanyuu","Satoshi Hojo","Miyo Takano","Kyosuke Irie","Jiro Tomitake","Oryo Sonozaki"]),
  ...makeBatch("umineko","Umineko When They Cry","umineko",["Battler Ushiromiya","Beatrice","Maria Ushiromiya","Jessica Ushiromiya","George Ushiromiya","Rosa Ushiromiya","Eva Ushiromiya","Krauss Ushiromiya","Natsuhi Ushiromiya","Kinzo Ushiromiya","Shannon","Kanon"])

];
const CHARACTER_BIOS: Record<string, string> = {
  "Marin Kitagawa": "An outgoing cosplayer whose love of craftsmanship and characters brings her together with reserved dollmaker Wakana Gojo.",
  "Wakana Gojo": "A quiet, dedicated hina-doll artisan who discovers confidence and friendship through making costumes.",
  "Kosei Arima": "A gifted pianist whose relationship with music changes after meeting the free-spirited violinist Kaori.",
  "Kaori Miyazono": "A vibrant violinist who performs with fearless emotion and challenges Kosei to rediscover music.",
  "Tomoya Okazaki": "A disillusioned student whose life changes as he forms bonds with Nagisa and the people around her.",
  "Nagisa Furukawa": "A gentle, determined student who dreams of reviving her school's drama club.",
  "Futaro Uesugi": "A highly capable but financially struggling tutor hired to help five sisters improve their grades.",
  "Ichika Nakano": "The eldest Nakano sister, an aspiring actress who often takes on a responsible big-sister role.",
  "Nino Nakano": "A fiercely protective sister whose sharp tongue hides deep loyalty and affection.",
  "Miku Nakano": "A quiet history enthusiast who expresses herself through her knowledge and growing confidence.",
  "Yotsuba Nakano": "An energetic, athletic sister who puts other people's needs before her own.",
  "Itsuki Nakano": "A serious, hardworking sister with a strong appetite and a dream of becoming a teacher.",
  "Shoko Komi": "A popular, elegant student who longs to make friends while struggling with severe communication anxiety.",
  "Hitohito Tadano": "An observant, ordinary-seeming student who makes it his mission to help Komi reach her goal.",
  "Misaki Ayuzawa": "The strict student council president who secretly works at a maid café to support her family.",
  "Takumi Usui": "A talented, perceptive student whose teasing confidence conceals a thoughtful and supportive side.",
  "Nana Osaki": "A fiercely independent punk-rock vocalist determined to make her band succeed in Tokyo.",
  "Nana Komatsu": "A romantic dreamer who moves to Tokyo seeking love, friendship and a place to belong.",
  "Narumi Momose": "An enthusiastic fujoshi who tries to keep her otaku interests private at her new workplace.",
  "Hirotaka Nifuji": "A calm, skilled gamer whose shared interests bring him closer to childhood friend Narumi.",
  "Sakuta Azusagawa": "A candid high-school student who helps people affected by mysterious adolescent-syndrome phenomena.",
  "Mai Sakurajima": "A well-known actress whose strange experiences bring her into Sakuta's life.",
  "Ganta Nakami": "An insomniac student who finds an unexpected refuge in the school's astronomy observatory.",
  "Isaki Magari": "A cheerful student with insomnia who rediscovers the joy of stargazing alongside Ganta.",
  "Mitsumi Iwakura": "An ambitious girl from the countryside whose optimism gradually wins over her new classmates.",
  "Sousuke Shima": "A friendly, popular student whose easygoing exterior hides complicated feelings about his past.",
  "Yuki Itose": "A university student with hearing loss who explores a wider world after meeting Itsuomi.",
  "Itsuomi Nagi": "A curious, multilingual university student who loves travelling and learning about other cultures.",
  "Yuu Koito": "A thoughtful student who loves romance stories but is unsure what romantic feelings mean to her.",
  "Touko Nanami": "A respected student council president who appears composed while struggling with her own identity.",
  "Mafuyu Sato": "A reserved young musician whose voice and songwriting reveal emotions he struggles to express.",
  "Ritsuka Uenoyama": "A talented guitarist whose passion for music is reignited when he hears Mafuyu sing.",
  "Kyotaro Ichikawa": "An introspective middle-schooler whose assumptions about his classmates are upended by Anna Yamada.",
  "Anna Yamada": "A cheerful model and snack lover whose growing friendship with Ichikawa changes both of them.",
  "Yona": "A sheltered princess forced into exile who grows into a determined leader seeking to protect her people.",
  "Son Hak": "Yona's fiercely loyal bodyguard, a formidable warrior with a playful side.",
  "Denji": "A poverty-stricken devil hunter whose simple dreams lead him into the dangerous world of Public Safety.",
  "Power": "A boastful Blood Fiend whose chaotic behaviour gradually gives way to genuine bonds.",
  "Aki Hayakawa": "A disciplined Public Safety devil hunter driven by revenge but deeply protective of his partners.",
  "Loid Forger": "An elite spy who creates a pretend family to carry out a mission requiring a perfect suburban appearance.",
  "Yor Forger": "A seemingly ordinary city worker who secretly operates as a highly skilled assassin.",
  "Anya Forger": "A telepathic child whose secret ability makes her the unpredictable heart of the Forger family.",
  "Asta": "A determined young orphan born without magic who aims to become the Wizard King through sheer effort.",
  "Yuno": "A gifted mage and Asta's childhood rival, pursuing the same dream with calm determination.",
  "Saitama": "A hero so powerful that ordinary battles no longer excite him, despite his earnest desire to be a hero.",
  "Genos": "A cyborg hero who becomes Saitama's devoted disciple while seeking the machine that destroyed his home.",
  "Yoichi Isagi": "A perceptive young striker who learns to trust his instincts and develop his own scoring weapon.",
  "Meguru Bachira": "A creative forward whose unpredictable dribbling is driven by his love of football.",
  "Shoyo Hinata": "A relentlessly energetic volleyball player who compensates for his height with speed and determination.",
  "Tobio Kageyama": "A technically gifted setter who must learn to build trust and communicate with his teammates.",
  "Senku Ishigami": "A science prodigy determined to rebuild civilization through knowledge after humanity is petrified.",
  "Edward Elric": "A brilliant young alchemist searching for a way to restore his brother's body after a forbidden experiment.",
  "Alphonse Elric": "Edward's kind-hearted younger brother, whose soul is bound to a suit of armour.",
  "Thorfinn": "A young warrior whose life is shaped by revenge before he begins searching for a different purpose.",
  "Askeladd": "A cunning mercenary leader whose intelligence and ambition make him a formidable strategist.",
  "Frieren": "An elven mage whose long lifespan leads her to reconsider the value of brief human connections.",
  "Fern": "A disciplined young mage and Frieren's apprentice, known for her precision and steady temperament.",
  "Stark": "A powerful but anxious warrior whose courage grows through travelling with Frieren and Fern.",
  "Shigeo Kageyama": "A gentle, emotionally reserved boy with immense psychic power who wants an ordinary life.",
  "Arataka Reigen": "A charismatic self-proclaimed spirit medium who relies on people skills and surprising wisdom.",
  "Momo Ayase": "A bold high-school girl whose encounter with the supernatural pulls her into bizarre adventures.",
  "Ken Takakura (Okarun)": "A shy occult enthusiast who gains strange powers after a supernatural encounter."
};

const roster: Character[] = baseRoster.map((character,index)=>{
  const rankPower = ({Common:0,Rare:1,Epic:2,Legendary:3,Mythic:4} as Record<Rank,number>)[character.rank];
  const value = Number((1 + (index % 4) * 0.5 + rankPower * 0.25).toFixed(1));
  const hash = [...character.id].reduce((sum,ch)=>sum+ch.charCodeAt(0),0);
  return {...character,description:CHARACTER_BIOS[character.name] ?? "",bonus:{type:hash%2===0?"income":"luck",value}};
});

const SOURCES = [
  { name: "Narutopedia", count: "1,457 listed items", url: "https://naruto.fandom.com/wiki/Category:Characters" },
  { name: "Bleach Wiki", count: "624 listed items", url: "https://bleach.fandom.com/wiki/Category:Characters" },
  { name: "My Hero Academia Wiki", count: "483 listed items", url: "https://myheroacademia.fandom.com/wiki/Category:Characters" },
  { name: "Fairy Tail Wiki", count: "653 listed items", url: "https://fairytail.fandom.com/wiki/Category:Characters" },
  { name: "Attack on Titan Wiki", count: "240 listed items", url: "https://attackontitan.fandom.com/wiki/Category:Characters" },
  { name: "Death Note Wiki", count: "426 listed items", url: "https://deathnote.fandom.com/wiki/Category:Characters" },
  { name: "Tokyo Ghoul Wiki", count: "301 listed items", url: "https://tokyoghoul.fandom.com/wiki/Category:Characters" },
  { name: "Jujutsu Kaisen Wiki", count: "144 listed items", url: "https://jujutsu-kaisen.fandom.com/wiki/Category:Characters" },
  { name: "Hunterpedia", count: "Character index", url: "https://hunterxhunter.fandom.com/wiki/Category:Characters" },
  { name: "One Piece Wiki", count: "Character index", url: "https://onepiece.fandom.com/wiki/Category:Characters" },
  { name: "Dragon Ball Wiki", count: "236 original DB entries; DBZ has a separate index", url: "https://dragonball.fandom.com/wiki/Category:DB_Characters" },
  { name: "Demon Slayer Wiki", count: "Manga and anime character index", url: "https://kimetsu-no-yaiba.fandom.com/wiki/Characters" },
  { name: "Evangelion Wiki", count: "58 core-series entries; broader media index is larger", url: "https://evangelion.fandom.com/wiki/Category:Neon_Genesis_Evangelion_characters" },
  { name: "Kaguya-sama official character page", count: "Official series cast", url: "https://kaguyasama-anime.com/3rd/character/" },
  { name: "Horimiya Wiki", count: "42 character pages", url: "https://horimiya.fandom.com/wiki/Category:Characters" },
  { name: "Toradora Wiki", count: "26 character entries", url: "https://tora-dora.fandom.com/wiki/Category:Characters" },
  { name: "Fruits Basket Wiki", count: "108 character entries", url: "https://fruitsbasket.fandom.com/wiki/Category:Characters" },
  { name: "Romance anime indexes", count: "Discovery reference for romance and slice-of-life additions", url: "https://anilist.org/anime/tv/genre/romance" },
  { name: "Anime & manga franchise directory", count: "Cross-series discovery reference", url: "https://daddyjim.com/wiki" },
];

type CharacterSourceData = { about: string; image: string };
const CHARACTER_SOURCE_CACHE = new Map<string, Promise<CharacterSourceData | null>>();
let jikanQueue: Promise<unknown> = Promise.resolve();
let jikanLastRequest = 0;

function jikanRequest(url: string) {
  const request = jikanQueue.then(async () => {
    const delay = Math.max(0, 360 - (Date.now() - jikanLastRequest));
    if (delay) await new Promise(resolve => setTimeout(resolve, delay));
    jikanLastRequest = Date.now();
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Character source returned ${response.status}`);
    return response.json();
  });
  jikanQueue = request.then(() => undefined, () => undefined);
  return request;
}

function normalizeCharacterName(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function loadCharacterSource(character: Character): Promise<CharacterSourceData | null> {
  const cached = CHARACTER_SOURCE_CACHE.get(character.id);
  if (cached) return cached;
  const request = (async () => {
    try {
      const searchUrl = new URL("https://api.jikan.moe/v4/characters");
      searchUrl.search = new URLSearchParams({ q: character.name, limit: "10" }).toString();
      const search = await jikanRequest(searchUrl.toString());
      const candidates = Array.isArray(search?.data) ? search.data : [];
      const target = normalizeCharacterName(character.name);
      const match = candidates.find((item: any) =>
        normalizeCharacterName(String(item?.name ?? "")) === target ||
        (Array.isArray(item?.nicknames) && item.nicknames.some((alias: string) => normalizeCharacterName(alias) === target))
      );
      if (!match?.mal_id) return null;
      const detail = await jikanRequest(`https://api.jikan.moe/v4/characters/${match.mal_id}/full`);
      const item = detail?.data;
      if (!item) return null;
      const about = String(item.about ?? "").replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim();
      const image = item.images?.webp?.image_url ?? item.images?.jpg?.image_url ?? "";
      const usableAbout = about.length > 45 ? about : "";
      const usableImage = typeof image === "string" && image.startsWith("https://") ? image : "";
      if (!usableAbout && !usableImage) return null;
      return { about: usableAbout, image: usableImage };
    } catch {
      return null;
    }
  })();
  CHARACTER_SOURCE_CACHE.set(character.id, request);
  return request;
}

function CharacterProfile({ character, fallback }: { character: Character; fallback: string }) {
  const [summary, setSummary] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    loadCharacterSource(character).then(source => {
      if (!active) return;
      setSummary(CHARACTER_BIOS[character.name] ?? source?.about ?? "");
      setLoading(false);
    });
    return () => { active = false; };
  }, [character.id, character.name]);
  const hasSpecificFallback = Boolean(fallback) && !fallback.includes("is a ") && !fallback.includes("Their story, personality");
  const text = summary || (hasSpecificFallback ? fallback : "");
  return <p className="mt-2 text-xs leading-relaxed text-foreground/80">{text || (loading ? "Loading character information…" : "No verified biography is available for this character yet.")}</p>;
}

function CharacterPortrait({ character, className = "" }: { character: Character; className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: "180px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    const controller = new AbortController();
    const findWikiImage = async () => {
      const page = new URL(character.wiki);
      const title = decodeURIComponent(page.pathname.split("/wiki/")[1] ?? "");
      if (!title) return "";
      const endpoint = new URL("/api.php", page.origin);
      endpoint.search = new URLSearchParams({
        action: "query", format: "json", formatversion: "2",
        prop: "pageimages", piprop: "thumbnail|original",
        pithumbsize: "480", pilicense: "any", titles: title, origin: "*",
      }).toString();
      const response = await fetch(endpoint.toString(), { signal: controller.signal });
      if (!response.ok) return "";
      const data = await response.json();
      const image = data?.query?.pages?.[0]?.thumbnail?.source ?? data?.query?.pages?.[0]?.original?.source;
      return typeof image === "string" && image.startsWith("https://") ? image : "";
    };
    loadCharacterSource(character).then(async source => {
      if (!active) return;
      if (source?.image) {
        setImageUrl(source.image);
        return;
      }
      try {
        const wikiImage = await findWikiImage();
        if (!active) return;
        if (wikiImage) {
          setImageUrl(wikiImage);
          return;
        }
        const commons = new URL("https://commons.wikimedia.org/w/api.php");
        commons.search = new URLSearchParams({
          action: "query", format: "json", generator: "search",
          gsrsearch: `${character.name} ${character.series}`,
          gsrnamespace: "6", gsrlimit: "8", prop: "imageinfo",
          iiprop: "url", iiurlwidth: "480", origin: "*",
        }).toString();
        const response = await fetch(commons.toString(), { signal: controller.signal });
        if (!response.ok) throw new Error("Commons lookup failed");
        const data = await response.json();
        const pages = Object.values(data?.query?.pages ?? {}) as Array<{ title?: string; imageinfo?: Array<{ thumburl?: string; url?: string }> }>;
        const words = character.name.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(word => word.length > 2);
        const match = pages.find(page => {
          const filename = (page.title ?? "").toLowerCase().replace(/[^a-z0-9 ]/g, " ");
          return words.length > 0 && words.every(word => filename.includes(word));
        });
        const commonsImage = match?.imageinfo?.[0]?.thumburl ?? match?.imageinfo?.[0]?.url ?? "";
        if (active && commonsImage.startsWith("https://")) setImageUrl(commonsImage);
        else if (active) setFailed(true);
      } catch {
        if (active && !controller.signal.aborted) setFailed(true);
      }
    });
    return () => { active = false; controller.abort(); };
  }, [visible, character.id, character.wiki]);

  const initials = character.name.split(/\s+/).slice(0, 2).map(part => part[0]).join("");
  return <div ref={containerRef} className={`character-portrait relative flex items-center justify-center overflow-hidden rounded-xl bg-muted/60 ${className}`}>
    {imageUrl ? <img src={imageUrl} alt={character.name} loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-contain"/> : <span className="font-display text-2xl font-black text-muted-foreground">{failed ? initials : "…"}</span>}
  </div>;
}

const initial: Save = { coins: 2500, owned: {}, pulls: 0, team: [], lastRegenAt: Date.now() };
function rollRank(luckBonus = 0): Rank {
  const weights = {...RATES, Rare:RATES.Rare*(1+luckBonus/100), Epic:RATES.Epic*(1+luckBonus*1.25/100), Legendary:RATES.Legendary*(1+luckBonus*1.5/100), Mythic:RATES.Mythic*(1+luckBonus*2/100)};
  const totalWeight = Object.values(weights).reduce((sum,value)=>sum+value,0);
  const n = Math.random() * totalWeight;
  let total = 0;
  for (const rank of [...RANKS].reverse()) { total += weights[rank]; if (n < total) return rank; }
  return "Common";
}
function loadSave(): Save {
  try { const raw = localStorage.getItem("anime-multiverse-save-v1"); if (raw) { const parsed=JSON.parse(raw); return {...initial,...parsed,team:Array.isArray(parsed.team)?parsed.team:[],lastRegenAt:Number(parsed.lastRegenAt??Date.now())}; } } catch { /* use fresh save */ }
  return initial;
}

export default function App() {
  const [save,setSave] = useState<Save>(initial);
  const [ready,setReady] = useState(false);
  const [search,setSearch] = useState("");
  const [series,setSeries] = useState("All series");
  const [selectedPack,setSelectedPack] = useState("General Pack");
  const [tab,setTab] = useState<"summon"|"collection"|"team"|"sources">("summon");
  const [reveals,setReveals] = useState<Reveal[]>([]);
  const [revealPhase,setRevealPhase] = useState<"charge"|"burst"|"reveal">("charge");
  const [revealedCount,setRevealedCount] = useState(0);
  const orderedReveals = useMemo(()=>[...reveals].sort((a,b)=>RANKS.indexOf(b.rank)-RANKS.indexOf(a.rank)),[reveals]);
  const activeTeam = useMemo(()=>roster.filter(c=>save.team.includes(c.id)&&save.owned[c.id]),[save.team,save.owned]);
  const incomeBonus = activeTeam.filter(c=>c.bonus.type==="income").reduce((sum,c)=>sum+c.bonus.value,0);
  const luckBonus = activeTeam.filter(c=>c.bonus.type==="luck").reduce((sum,c)=>sum+c.bonus.value,0);
  useEffect(()=>{
    if(!reveals.length)return;
    setRevealPhase("charge");setRevealedCount(0);
    const burstTimer=window.setTimeout(()=>setRevealPhase("burst"),650);
    const revealTimer=window.setTimeout(()=>{setRevealPhase("reveal");setRevealedCount(1);},1050);
    return()=>{window.clearTimeout(burstTimer);window.clearTimeout(revealTimer);};
  },[reveals]);
  useEffect(()=>{
    if(revealPhase!=="reveal"||revealedCount>=orderedReveals.length)return;
    const timer=window.setTimeout(()=>setRevealedCount(n=>Math.min(n+1,orderedReveals.length)),320);
    return()=>window.clearTimeout(timer);
  },[revealPhase,revealedCount,orderedReveals.length]);
  useEffect(()=>{setSave(loadSave());setReady(true);},[]);
  useEffect(()=>{if(!ready)return;const interval=1000/(1+incomeBonus/100);const timer=window.setInterval(()=>setSave(current=>{const now=Date.now();const last=Number(current.lastRegenAt??now);const gained=Math.floor(Math.max(0,now-last)/interval);if(gained<1)return current;return {...current,coins:Math.min(5000,current.coins+gained),lastRegenAt:last+gained*interval};}),5000);return()=>window.clearInterval(timer);},[ready,incomeBonus]);
  useEffect(()=>{if(ready) localStorage.setItem("anime-multiverse-save-v1",JSON.stringify(save));},[save,ready]);
  const seriesList = useMemo(()=>["All series",...Array.from(new Set(roster.map(c=>c.series))).sort()],[ ]);
  const ownedCount = Object.keys(save.owned).filter(id=>save.owned[id]>0).length;
  const filtered = roster.filter(c=>(series==="All series"||c.series===series)&&c.name.toLowerCase().includes(search.toLowerCase()));
  function summon(count:1|10) {
    const cost=count*100;
    if(save.coins<cost) return;
    const packRoster = selectedPack === "General Pack" ? roster : roster.filter(c=>c.series===selectedPack);
    if (!packRoster.length) return;
    const pulled:Character[]=[];
    for(let i=0;i<count;i++){
      const rank=rollRank(luckBonus);
      const rankedPool=packRoster.filter(c=>c.rank===rank);
      const pool=rankedPool.length ? rankedPool : packRoster;
      pulled.push(pool[Math.floor(Math.random()*pool.length)]??packRoster[0]);
    }
    const owned={...save.owned};
    let coins=save.coins-cost;
    const revealBatch = pulled.map(c => ({ ...c, wasOwned: (owned[c.id] ?? 0) > 0 }));
    for(const c of pulled){if(owned[c.id]) coins+=25;owned[c.id]=(owned[c.id]??0)+1;}
    setSave({...save,coins,owned,pulls:save.pulls+count});
    setReveals(revealBatch);
  }
  return <main className="app-shell mx-auto max-w-7xl px-4 pb-12 pt-5 sm:px-6">
    <header className="topbar mb-6 flex items-center justify-between gap-4 rounded-2xl border border-hairline bg-card/90 px-4 py-3 backdrop-blur-xl">
      <div className="flex items-center gap-3"><div className="brand-mark flex size-10 items-center justify-center rounded-xl"><Sparkles className="size-5"/></div><div><p className="text-xs font-black tracking-[0.2em]">AMX / ARCHIVE</p><p className="text-[10px] tracking-[0.16em] text-muted-foreground">MULTIVERSE COLLECTION PROJECT</p></div></div>
      <div className="hidden text-right sm:block"><p className="text-[10px] font-bold tracking-[0.18em] text-muted-foreground">COLLECTOR STATUS</p><p className="text-sm font-bold">Field Researcher <span className="text-secondary">/ 01</span></p></div>
    </header>
    <div className="hero-panel relative mb-6 overflow-hidden rounded-3xl border border-primary/30 bg-linear-to-br from-primary/15 via-card to-card p-5 sm:p-8">
      <p className="text-xs font-bold tracking-[0.2em] text-muted-foreground">INDEPENDENT GAME</p>
      <p className="mt-5 label-caps text-secondary">Cross-world character acquisition</p>
      <h1 className="mt-2 font-display text-3xl tracking-wide sm:text-5xl">ANIME MULTIVERSE</h1>
      <p className="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground">An interdimensional character archive. Recruit fighters, strategists, pilots and romantic icons across action and romance worlds. Build a collection, then assemble a five-character squad whose passive abilities improve your income or summon luck.</p>
      <div className="mt-6 grid grid-cols-3 gap-2">
        <div className="stat-panel rounded-2xl bg-background/70 p-3"><p className="label-caps text-muted-foreground">Coins</p><p className="mt-1 font-display text-2xl">{save.coins.toLocaleString()}</p><p className="mt-1 text-[10px] text-secondary">+{incomeBonus.toFixed(1)}% team income</p></div>
        <div className="rounded-2xl bg-background/70 p-3"><p className="label-caps text-muted-foreground">Collected</p><p className="mt-1 font-display text-2xl">{ownedCount}/{roster.length}</p></div>
        <div className="rounded-2xl bg-background/70 p-3"><p className="label-caps text-muted-foreground">Pulls</p><p className="mt-1 font-display text-2xl">{save.pulls.toLocaleString()}</p></div>
      </div>
    </div>
    <div className="section-tabs mb-5 flex flex-wrap gap-2">
      {(["summon","collection","team","sources"] as const).map(t=><button key={t} onClick={()=>setTab(t)} className={`tab-button rounded-full px-4 py-2 text-xs font-black capitalize ${tab===t?"bg-primary text-primary-foreground":"border border-hairline bg-card text-muted-foreground"}`}>{t==="sources"?"Wiki sources":t==="team"?"My team":t}</button>)}
    </div>
    {tab==="summon"&&<section className="content-panel rounded-3xl border border-hairline bg-card p-5 sm:p-6">
      <div className="flex items-center gap-2"><Dices className="size-5 text-primary"/><h2 className="font-display text-2xl">MULTIVERSE SUMMON</h2></div>
      <p className="mt-2 text-sm text-muted-foreground">Choose the General Pack to summon from every series, or focus your pulls on one anime. Every pull costs 100 coins; duplicates grant 25 coins back. Coins regenerate at 60 per minute by default, up to 5,000.</p>
      <div className="mt-5 rounded-2xl border border-primary/30 bg-background/70 p-4">
        <label className="block text-xs font-black uppercase tracking-[0.16em] text-secondary" htmlFor="summon-pack">Choose your summon pack</label>
        <select id="summon-pack" value={selectedPack} onChange={event=>setSelectedPack(event.target.value)} className="mt-2 w-full rounded-xl border border-hairline bg-card px-3 py-3 text-sm font-bold">
          <option value="General Pack">General Pack · All series</option>
          {seriesList.slice(1).map(name=><option key={name} value={name}>{name} Pack</option>)}
        </select>
        <p className="mt-2 text-xs text-muted-foreground">{selectedPack === "General Pack" ? `All ${roster.length} characters across ${seriesList.length-1} series are eligible.` : `${roster.filter(c=>c.series===selectedPack).length} characters from ${selectedPack} are eligible.`} Rarity odds stay the same in every pack.</p>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3"><button onClick={()=>summon(1)} disabled={save.coins<100} className="summon-button rounded-2xl bg-primary px-4 py-4 font-display text-lg text-primary-foreground disabled:opacity-40">SUMMON ×1 <span className="block text-xs">100 coins</span></button><button onClick={()=>summon(10)} disabled={save.coins<1000} className="summon-button summon-button-secondary rounded-2xl border border-primary/50 bg-primary/10 px-4 py-4 font-display text-lg text-foreground disabled:opacity-40">SUMMON ×10 <span className="block text-xs">1,000 coins</span></button></div>
      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-5">{RANKS.map(r=><div key={r} className="rounded-xl bg-muted/60 p-3"><p className="text-xs font-black">{r}</p><p className="mt-1 font-display text-xl">{RATES[r]}%</p></div>)}</div><p className="mt-3 text-xs text-secondary">Active team luck: +{luckBonus.toFixed(1)}% weighting to Rare and above (odds are normalized).</p>
      
    </section>}
    {tab==="collection"&&<section><div className="mb-4 flex flex-wrap gap-2"><label className="flex min-w-48 flex-1 items-center gap-2 rounded-xl border border-hairline bg-card px-3"><Search className="size-4 text-muted-foreground"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search character..." className="w-full bg-transparent py-2 text-sm outline-none"/></label><select value={series} onChange={e=>setSeries(e.target.value)} className="rounded-xl border border-hairline bg-card px-3 py-2 text-sm">{seriesList.map(s=><option key={s}>{s}</option>)}</select></div><p className="mb-3 text-xs text-muted-foreground">{filtered.length} characters · {ownedCount} collected · {new Set(filtered.map(c=>c.series)).size} series</p><div className="space-y-8">{Array.from(new Set(filtered.map(c=>c.series))).sort((a,b)=>a.localeCompare(b)).map(seriesName=>{const seriesCharacters=filtered.filter(c=>c.series===seriesName);const seriesOwned=seriesCharacters.filter(c=>(save.owned[c.id]??0)>0).length;return <section key={seriesName} className="overflow-hidden rounded-2xl border border-hairline bg-card/40"><div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-background/70 px-4 py-3"><div><h3 className="font-display text-lg font-bold tracking-wide">{seriesName}</h3><p className="mt-0.5 text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Franchise collection</p></div><span className="rounded-full border border-hairline px-3 py-1 text-xs font-bold text-secondary">{seriesOwned}/{seriesCharacters.length} collected</span></div><div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-3 lg:grid-cols-4">{seriesCharacters.map(c=>{const copies=save.owned[c.id]??0;return <div key={c.id} className={`rounded-2xl border p-3 ${copies?"border-primary/40 bg-primary/5":"border-hairline bg-card opacity-75"}`}><div className="flex items-center justify-between gap-2"><span className="text-[10px] font-black uppercase text-secondary">{c.rank}</span><span className="text-xs font-bold">{copies? `×${copies}`:"???"}</span></div><CharacterPortrait character={c} className="mb-3 mt-2 h-36 w-full"/><p className="mt-2 font-bold">{copies?c.name:"Undiscovered"}</p><p className="mt-1 text-xs text-muted-foreground">{c.series}</p>{copies?<CharacterProfile character={c} fallback={c.description}/>:<p className="mt-2 text-xs leading-relaxed text-foreground/80">Summon this character to unlock their in-game profile.</p>}<p className={"mt-2 text-[10px] font-bold "+(c.bonus.type==="income"?"text-secondary":"text-primary")}>+{c.bonus.value.toFixed(1)}% {c.bonus.type}</p></div>})}</div></section>})}</div></section>}
    {tab==="team"&&<section className="rounded-3xl border border-hairline bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="label-caps text-secondary">Squad formation</p><h2 className="mt-1 font-display text-3xl">YOUR TEAM</h2><p className="mt-2 text-sm text-muted-foreground">Choose up to five characters you own. Every character has a passive income or luck bonus; only your active team contributes.</p></div><div className="rounded-xl bg-background px-4 py-3"><p className="label-caps text-muted-foreground">Team slots</p><p className="font-display text-2xl">{activeTeam.length}/5</p></div></div>
      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3"><div className="rounded-xl border border-hairline bg-background p-3"><p className="label-caps text-muted-foreground">Income bonus</p><p className="mt-1 font-display text-2xl text-secondary">+{incomeBonus.toFixed(1)}%</p><p className="text-xs text-muted-foreground">Faster coin regeneration</p></div><div className="rounded-xl border border-hairline bg-background p-3"><p className="label-caps text-muted-foreground">Luck bonus</p><p className="mt-1 font-display text-2xl text-primary">+{luckBonus.toFixed(1)}%</p><p className="text-xs text-muted-foreground">Higher-rank weighting</p></div><div className="rounded-xl border border-hairline bg-background p-3"><p className="label-caps text-muted-foreground">Owned characters</p><p className="mt-1 font-display text-2xl">{ownedCount}</p><p className="text-xs text-muted-foreground">Available to recruit</p></div></div>
      <h3 className="mt-6 font-display text-xl">ACTIVE SQUAD</h3>
      {activeTeam.length===0?<p className="mt-2 rounded-xl border border-dashed border-hairline p-5 text-sm text-muted-foreground">Your team is empty. Summon characters, then add them below.</p>:<div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">{activeTeam.map((c,i)=><div key={c.id} className="flex items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 p-3"><CharacterPortrait character={c} className="h-14 w-14 shrink-0"/><div className="min-w-0"><p className="text-[10px] font-black text-secondary">SLOT {i+1} · {c.rank}</p><p className="truncate font-bold">{c.name}</p><p className="text-xs text-muted-foreground">{c.bonus.type==="income"?"Income":"Luck"} +{c.bonus.value.toFixed(1)}%</p></div><button onClick={()=>setSave(current=>({...current,team:current.team.filter(id=>id!==c.id)}))} className="rounded-lg border border-hairline px-3 py-2 text-xs font-bold">Remove</button></div>)}</div>}
      <h3 className="mt-7 font-display text-xl">YOUR RECRUITS</h3><p className="mt-1 text-xs text-muted-foreground">Only characters you have discovered can join the team.</p>
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">{roster.filter(c=>(save.owned[c.id]??0)>0).map(c=>{const selected=save.team.includes(c.id);return <div key={c.id} className="flex items-center justify-between gap-3 rounded-xl border border-hairline bg-background p-3"><CharacterPortrait character={c} className="h-14 w-14 shrink-0"/><div className="min-w-0"><p className="truncate font-bold">{c.name}</p><p className="text-xs text-muted-foreground">{c.series} · {c.rank}</p><CharacterProfile character={c} fallback={c.description}/><p className={"mt-1 text-xs font-bold "+(c.bonus.type==="income"?"text-secondary":"text-primary")}>+{c.bonus.value.toFixed(1)}% {c.bonus.type}</p></div><button disabled={!selected&&save.team.length>=5} onClick={()=>setSave(current=>({...current,team:selected?current.team.filter(id=>id!==c.id):[...current.team,c.id]}))} className={"shrink-0 rounded-lg px-3 py-2 text-xs font-black disabled:opacity-30 "+(selected?"border border-primary/40 text-primary":"bg-primary text-primary-foreground")}>{selected?"On team":"Add to team"}</button></div>})}</div>
      {ownedCount===0&&<p className="mt-3 text-sm text-muted-foreground">You haven't discovered anyone yet. Head to Summon to recruit your first characters.</p>}
    </section>}
    {tab==="sources"&&<section className="rounded-3xl border border-hairline bg-card p-5"><div className="flex items-center gap-2"><BookOpen className="size-5 text-secondary"/><h2 className="font-display text-2xl">WIKI RESEARCH</h2></div><p className="mt-2 text-sm text-muted-foreground">The catalogue is being expanded in reviewable batches from franchise character indexes. Source index counts are larger than the in-game roster and are not represented as completion claims. Character profiles and short descriptions are displayed directly in-game; wiki references are used only to retrieve available portraits.</p><div className="mt-4 divide-y divide-hairline">{SOURCES.map(s=><a key={s.name} href={s.url} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-3 py-3"><span className="font-bold">{s.name}<span className="mt-1 block text-xs font-normal text-muted-foreground">{s.count}</span></span><span className="text-xs text-primary">Open wiki ↗</span></a>)}</div><p className="mt-4 rounded-xl bg-muted/60 p-3 text-xs leading-relaxed text-muted-foreground">This is an expanding roster, not a claim that every franchise is complete. Wiki indexes vary in completeness and include manga-only, game-only, duplicate and unnamed entries. Named characters are added in reviewable batches.</p></section>}
    {reveals.length>0&&<div className="summon-overlay fixed inset-0 z-[80] flex flex-col items-center justify-center overflow-y-auto px-4 py-8" role="dialog" aria-modal="true" aria-label="Summon results" onClick={()=>{setRevealPhase("reveal");setRevealedCount(orderedReveals.length);}}>
      {revealPhase!=="reveal"?<div className="summon-charge flex min-h-[70vh] w-full flex-col items-center justify-center" onClick={e=>e.stopPropagation()}>
        <div className="summon-heart-stage relative flex size-56 items-center justify-center">
          <span className="summon-ring absolute inset-0 rounded-full border"/>
          <span className="summon-ring summon-ring-delay absolute inset-0 rounded-full border"/>
          <Heart className="summon-heart-icon absolute size-28" strokeWidth={1}/>
          <Heart className="summon-heart-fill absolute size-28" strokeWidth={1}/>
        </div>
        <p className="mt-7 font-display text-2xl tracking-wide">Testing your luck…</p>
        <p className="mt-2 text-xs text-muted-foreground">The multiverse is deciding your fate.</p>
        {revealPhase==="burst"&&<div className={`summon-burst summon-burst-${orderedReveals[orderedReveals.length-1]?.rank.toLowerCase()} pointer-events-none absolute inset-0`}/>}
        <button onClick={e=>{e.stopPropagation();setRevealPhase("reveal");setRevealedCount(orderedReveals.length);}} className="absolute bottom-8 rounded-full border border-hairline-strong bg-background/80 px-5 py-2 text-xs font-bold">Skip animation</button>
      </div>:<div className="summon-results mx-auto flex min-h-full w-full max-w-5xl flex-col items-center justify-center rounded-3xl border border-hairline bg-background/95 p-4 text-center sm:p-6" onClick={e=>e.stopPropagation()}>
        <p className="label-caps text-secondary">Your results</p><h2 className="mt-1 font-display text-4xl tracking-wide">SUMMON!</h2>
        <p className="mt-2 text-xs text-muted-foreground">{revealedCount>=orderedReveals.length?"Every card has been revealed.":`Revealing the cards… ${revealedCount} / ${orderedReveals.length}`}</p>
        <div className="mt-3 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{width:`${revealedCount/Math.max(orderedReveals.length,1)*100}%`}}/></div>
        <div className={`mt-6 grid w-full gap-3 ${orderedReveals.length===1?"max-w-xs grid-cols-1":"max-w-4xl grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"}`}>
          {orderedReveals.slice(0,revealedCount).map((c,i)=><div key={`${c.id}-${i}-${save.pulls}`} style={{animationDelay:"0ms"}} className={`reveal-card reveal-${c.rank.toLowerCase()} ${c.wasOwned?"reveal-duplicate":"reveal-new"} summon-card-flip rounded-2xl border border-hairline bg-background p-3 text-left`}>
            <div className="reveal-card-top flex items-center justify-between gap-2"><p className="text-[10px] font-black uppercase tracking-[0.18em]">{c.rank}</p><span className="text-[9px] font-black tracking-[0.12em]">{c.wasOwned?"DUPLICATE":"NEW ENTRY"}</span></div>
            <CharacterPortrait character={c} className="mt-4 h-32 w-full"/>
            <p className="mt-4 font-bold">{c.name}</p><p className="mt-1 text-xs text-muted-foreground">{c.series}</p><CharacterProfile character={c} fallback={c.description}/><p className="mt-2 text-[10px] font-bold text-secondary">+{c.bonus.value.toFixed(1)}% {c.bonus.type}</p>
            <p className={`mt-3 text-[10px] font-black tracking-[0.12em] ${c.wasOwned?"text-secondary":"text-primary"}`}>{c.wasOwned?"DUPLICATE · +25 COINS":"NEW ARCHIVE ENTRY"}</p>
          </div>)}
        </div>
        {revealedCount>=orderedReveals.length?<div className="mt-6 flex w-full max-w-sm flex-col gap-3">
          <p className="text-xs text-muted-foreground">{reveals.filter(c=>!c.wasOwned).length} new entries · {reveals.filter(c=>c.wasOwned).length} duplicates</p>
          <button onClick={()=>{setReveals([]);setRevealedCount(0);setRevealPhase("charge");}} className="rounded-full bg-primary px-12 py-3 font-display text-lg text-primary-foreground">Continue</button>
        </div>:<button onClick={()=>setRevealedCount(orderedReveals.length)} className="mt-6 rounded-full border border-hairline-strong bg-card px-8 py-3 text-sm font-bold">Reveal all</button>}
      </div>}
    </div>}
    <p className="mt-8 border-t border-hairline pt-5 text-center text-[10px] font-semibold tracking-[0.16em] text-muted-foreground">AMX ARCHIVE SYSTEM · LOCAL SAVE · INDEPENDENT PROGRESSION</p>
  </main>;
}
