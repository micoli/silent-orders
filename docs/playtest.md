# Playtest report

What the simulated player of [ADR 0010](adr/0010-missions-are-proved-by-a-simulated-player.md) made of each mission, alone, giving one order at a time, without pausing or loading a save. Produced by `npm run playtest` on 2026-12-26.

- **Steady**: games won out of 4 by a hand that reacts within 0.3 to 0.6 s and clicks within 0.15 cell of its target.
- **Sloppy**: games won out of 6 by a hand that reacts within 0.4 to 1.3 s and clicks within 0.35 cell. Six long missions, marked –, were not measured with it, and played twice only by the steady hand.
- **Time** and **orders a minute**: the steady game that is committed and replayed by the tests. The fast medal asks for about 1.6 times that time.

| Rank | Mission | Era | Guards | Objectives | Steady | Sloppy | Time | Orders a minute |
|---|---|---|---|---|---|---|---|---|
| – | Training yard | cold-war | 4 | 3 | 4/4 | 6/6 | 1:38 | 19.6 |
| 1 | The oasis | 1943 | 3 | 2 | 4/4 | 6/6 | 0:49 | 25.6 |
| 2 | The Vistula bridge | 1943 | 4 | 2 | 4/4 | 6/6 | 0:44 | 8.1 |
| 3 | Opera square | cold-war | 4 | 2 | 4/4 | 6/6 | 0:47 | 10.2 |
| 4 | The villa on the lake | cold-war | 4 | 2 | 4/4 | 6/6 | 0:51 | 14.0 |
| 5 | The orchard | 1943 | 3 | 2 | 4/4 | 5/6 | 0:42 | 21.4 |
| 6 | The tin mine | cold-war | 4 | 3 | 4/4 | 6/6 | 0:59 | 19.5 |
| 7 | The village on stilts | 1943 | 4 | 2 | 4/4 | 6/6 | 1:01 | 24.5 |
| 8 | The tobacco barn | cold-war | 4 | 2 | 4/4 | 6/6 | 1:06 | 20.1 |
| 9 | The trail under the trees | cold-war | 4 | 3 | 4/4 | 6/6 | 1:16 | 14.1 |
| 10 | The Brest jetty | 1943 | 5 | 2 | 4/4 | 6/6 | 1:01 | 24.7 |
| 11 | The mail car | cold-war | 5 | 2 | 4/4 | 6/6 | 1:13 | 13.2 |
| 12 | The mountain relay | 2020s | 6 | 2 | 4/4 | 6/6 | 0:52 | 16.3 |
| 13 | The last tango | cold-war | 6 | 2 | 4/4 | 6/6 | 0:54 | 17.9 |
| 14 | The cold store | 2020s | 5 | 2 | 4/4 | 6/6 | 1:22 | 16.1 |
| 15 | The mountain pass | cold-war | 5 | 3 | 4/4 | 6/6 | 1:23 | 18.7 |
| 16 | The Burma bridge | 1943 | 6 | 3 | 4/4 | 6/6 | 1:00 | 17.0 |
| 17 | The steelworks | 2020s | 6 | 3 | 4/4 | 6/6 | 1:01 | 9.8 |
| 18 | The multi-storey car park | 2020s | 6 | 2 | 4/4 | 6/6 | 1:04 | 16.0 |
| 19 | The safari lodge | cold-war | 6 | 2 | 4/4 | 6/6 | 1:08 | 25.4 |
| 20 | The courthouse | 2020s | 6 | 2 | 4/4 | 6/6 | 1:09 | 24.3 |
| 21 | The estancia | cold-war | 5 | 2 | 4/4 | 5/6 | 1:05 | 18.5 |
| 22 | The Inca terraces | cold-war | 7 | 3 | 4/4 | 6/6 | 0:53 | 12.5 |
| 23 | The casbah | 1943 | 6 | 2 | 4/4 | 6/6 | 1:17 | 17.8 |
| 24 | The downtown branch | 2020s | 6 | 3 | 4/4 | 6/6 | 1:18 | 19.2 |
| 25 | The freeport | 2020s | 5 | 2 | 3/4 | 6/6 | 1:09 | 15.7 |
| 26 | The rubber plantation | 1943 | 5 | 2 | 4/4 | 5/6 | 1:10 | 19.6 |
| 27 | The café in Casablanca | 1943 | 6 | 2 | 4/4 | 6/6 | 1:21 | 22.3 |
| 28 | The Amazon strip | cold-war | 5 | 3 | 4/4 | 6/6 | 1:45 | 15.4 |
| 29 | The signal beach | cold-war | 5 | 3 | 4/4 | 6/6 | 1:47 | 20.1 |
| 30 | The Kowloon tailor | cold-war | 6 | 2 | 4/4 | 6/6 | 1:25 | 19.0 |
| 31 | The Bizerte submarine | 1943 | 7 | 3 | 4/4 | 6/6 | 1:04 | 12.2 |
| 32 | The Santiago archives | cold-war | 7 | 3 | 4/4 | 6/6 | 1:07 | 20.5 |
| 33 | The Shanghai lane | 1943 | 6 | 2 | 4/4 | 6/6 | 1:33 | 18.1 |
| 34 | The New Guinea airstrip | 1943 | 6 | 2 | 4/4 | 6/6 | 1:36 | 13.1 |
| 35 | The sugar mill | cold-war | 6 | 3 | 4/4 | 6/6 | 1:38 | 17.2 |
| 36 | The Cholon warehouse | 1943 | 6 | 3 | 4/4 | 6/6 | 1:38 | 15.3 |
| 37 | The paper mill | 2020s | 7 | 3 | 4/4 | 6/6 | 1:15 | 24.8 |
| 38 | The Hanoi villa | 1943 | 6 | 3 | 4/4 | 6/6 | 1:40 | 14.9 |
| 39 | The Macau night | cold-war | 6 | 3 | 4/4 | 5/6 | 1:10 | 24.2 |
| 40 | The tram depot | 2020s | 7 | 3 | 4/4 | 6/6 | 1:23 | 8.7 |
| 41 | St Luke’s hospital | 2020s | 7 | 3 | 4/4 | 6/6 | 1:25 | 18.3 |
| 42 | The mill | 1943 | 4 | 2 | 4/4 | 4/6 | 1:32 | 21.0 |
| 43 | The embassy | cold-war | 6 | 3 | 4/4 | 6/6 | 1:25 | 7.8 |
| 44 | The El Agheila strip | 1943 | 6 | 3 | 4/4 | 6/6 | 1:53 | 17.6 |
| 45 | The Havana casino | cold-war | 7 | 2 | 4/4 | 6/6 | 1:31 | 19.2 |
| 46 | The MiGs of Kep | cold-war | 7 | 3 | 4/4 | 6/6 | 1:32 | 16.3 |
| 47 | The night market | 2020s | 7 | 2 | 4/4 | 6/6 | 1:33 | 23.8 |
| 48 | The Kabul depot | cold-war | 8 | 3 | 4/4 | 6/6 | 1:16 | 16.5 |
| 49 | The Mareth line | 1943 | 7 | 2 | 4/4 | 6/6 | 1:40 | 22.8 |
| 50 | The Tobruk quay | 1943 | 5 | 3 | 4/4 | 6/6 | 2:27 | 20.8 |
| 51 | The shopping mall | 2020s | 7 | 2 | 4/4 | 6/6 | 1:41 | 22.0 |
| 52 | The temple in the jungle | 1943 | 6 | 3 | 4/4 | 5/6 | 1:38 | 17.7 |
| 53 | The consulate | 2020s | 7 | 3 | 4/4 | 5/6 | 1:17 | 14.8 |
| 54 | The hill of Rio | cold-war | 6 | 2 | 4/4 | 5/6 | 1:41 | 20.8 |
| 55 | The Maracaibo derricks | cold-war | 6 | 3 | 4/4 | 5/6 | 1:44 | 21.4 |
| 56 | The tower building site | 2020s | 7 | 3 | 4/4 | 6/6 | 1:55 | 15.7 |
| 57 | The oil terminal | 2020s | 6 | 2 | 4/4 | 6/6 | 2:19 | 9.9 |
| 58 | The Berbera radar | cold-war | 5 | 3 | 4/4 | 4/6 | 1:37 | 20.3 |
| 59 | The column’s bivouac | 1943 | 4 | 3 | 3/4 | 5/6 | 2:01 | 14.9 |
| 60 | The robots of line B | 2020s | 8 | 2 | 4/4 | 6/6 | 1:34 | 19.7 |
| 61 | Live on air | 2020s | 7 | 3 | 4/4 | 6/6 | 1:58 | 17.3 |
| 62 | The Atlas train | 1943 | 5 | 3 | 4/4 | 3/6 | 1:16 | 15.8 |
| 63 | The Rangoon rice mill | 1943 | 5 | 3 | 3/4 | 5/6 | 1:51 | 20.0 |
| 64 | The Kasserine pass | 1943 | 5 | 3 | 4/4 | 4/6 | 2:02 | 10.9 |
| 65 | The listening post | cold-war | 7 | 3 | 4/4 | 6/6 | 2:23 | 15.5 |
| 66 | The shipyard | 2020s | 6 | 3 | 4/4 | 5/6 | 2:15 | 21.3 |
| 67 | The closed wing | cold-war | 5 | 2 | 4/4 | 3/6 | 1:32 | 22.7 |
| 68 | Suite 21 | 2020s | 7 | 2 | 2/4 | 6/6 | 1:27 | 17.2 |
| 69 | The giant blades | 2020s | 7 | 3 | 4/4 | 4/6 | 1:28 | 19.7 |
| 70 | The police pound | 2020s | 6 | 2 | 4/4 | 5/6 | 2:26 | 23.8 |
| 71 | The cement works | 2020s | 7 | 3 | 4/4 | 5/6 | 2:06 | 21.9 |
| 72 | The Cienfuegos trucks | cold-war | 6 | 3 | 4/4 | 3/6 | 1:25 | 19.7 |
| 73 | The metro station | 2020s | 7 | 2 | 4/4 | 4/6 | 1:44 | 17.9 |
| 74 | The brewery | 2020s | 6 | 2 | 4/4 | 4/6 | 2:09 | 24.6 |
| 75 | The Havana freighter | cold-war | 7 | 3 | 3/4 | 6/6 | 2:20 | 14.2 |
| 76 | The three bells | 1943 | 5 | 2 | 4/4 | 2/6 | 1:28 | 13.0 |
| 77 | The peak of Hong Kong | 1943 | 5 | 3 | 3/4 | 4/6 | 2:03 | 16.0 |
| 78 | The incinerator | 2020s | 7 | 3 | 4/4 | 4/6 | 1:55 | 23.6 |
| 79 | The substation | 2020s | 6 | 3 | 2/4 | 6/6 | 2:18 | 24.3 |
| 80 | The Timbuktu manuscripts | 1943 | 5 | 3 | 3/4 | 3/6 | 1:38 | 21.4 |
| 81 | The Majestic hotel | cold-war | 7 | 2 | 4/4 | 3/6 | 1:25 | 23.9 |
| 82 | The chemical plant | 2020s | 8 | 3 | 4/4 | 6/6 | 2:43 | 21.4 |
| 83 | The Borneo camp | 1943 | 8 | 3 | 3/4 | 6/6 | 2:11 | 23.8 |
| 84 | Parcel 88-114 | 2020s | 8 | 2 | 3/4 | 5/6 | 1:43 | 22.2 |
| 85 | The rice fields | 1943 | 5 | 2 | 3/4 | 2/6 | 1:13 | 25.3 |
| 86 | The Mandalay monastery | 1943 | 7 | 3 | 4/4 | 4/6 | 2:08 | 19.2 |
| 87 | The Nile steamer | 1943 | 6 | 2 | 4/4 | 2/6 | 1:29 | 26.1 |
| 88 | The fort of Dakar | 1943 | 6 | 2 | 4/4 | 2/6 | 1:32 | 18.9 |
| 89 | Radio Algiers | cold-war | 7 | 3 | 4/4 | 3/6 | 1:46 | 21.6 |
| 90 | The gigafactory | 2020s | 7 | 3 | 4/4 | 4/6 | 2:26 | 24.2 |
| 91 | The rail yard | 1943 | 8 | 3 | 3/4 | 6/6 | 2:40 | 26.3 |
| 92 | The checkpoint | cold-war | 6 | 2 | 3/4 | 5/6 | 1:36 | 23.2 |
| 93 | The desert depot | 1943 | 7 | 4 | 4/4 | 6/6 | 2:53 | 18.4 |
| 94 | The arctic station | cold-war | 8 | 3 | 4/4 | 6/6 | 2:45 | 16.4 |
| 95 | The solar farm | 2020s | 6 | 3 | 4/4 | 6/6 | 3:25 | 14.6 |
| 96 | The Java refinery | 1943 | 7 | 3 | 4/4 | 4/6 | 2:32 | 20.6 |
| 97 | The Atacama observatory | cold-war | 6 | 3 | 4/4 | 2/6 | 1:53 | 22.2 |
| 98 | The scrapyard | 2020s | 6 | 3 | 4/4 | 3/6 | 2:28 | 25.9 |
| 99 | A night at the museum | 2020s | 8 | 3 | 4/4 | 3/6 | 1:42 | 18.8 |
| 100 | The rooftop party | 2020s | 6 | 2 | 4/4 | 3/6 | 2:29 | 18.1 |
| 101 | The Aswan building site | cold-war | 7 | 3 | 4/4 | 2/6 | 1:46 | 24.2 |
| 102 | The Singapore docks | 1943 | 6 | 2 | 4/4 | 2/6 | 2:17 | 16.6 |
| 103 | The Katanga mine | 1943 | 6 | 3 | 3/4 | 4/6 | 3:02 | 16.9 |
| 104 | The paper sacks | cold-war | 12 | 4 | 4/4 | 6/6 | 2:49 | 21.7 |
| 105 | The Lunda diamonds | cold-war | 6 | 3 | 4/4 | 0/6 | 1:55 | 20.8 |
| 106 | The ksar | 1943 | 6 | 2 | 3/4 | 1/6 | 2:04 | 22.2 |
| 107 | The gliders of Heraklion | 1943 | 11 | 5 | 4/4 | 6/6 | 3:28 | 15.9 |
| 108 | The thirty-eighth parallel | cold-war | 6 | 3 | 4/4 | 2/6 | 3:20 | 21.0 |
| 109 | The desert rocket | cold-war | 7 | 3 | 4/4 | 0/6 | 2:08 | 20.2 |
| 110 | The helicopter base | cold-war | 12 | 5 | 4/4 | 6/6 | 3:34 | 14.9 |
| 111 | The missile wood | cold-war | 10 | 4 | 4/4 | 6/6 | 4:34 | 19.9 |
| 112 | The Amsterdam registry | 1943 | 11 | 4 | 4/4 | 5/6 | 4:03 | 18.3 |
| 113 | The coastal battery | 1943 | 9 | 4 | 4/4 | 4/6 | 4:29 | 16.5 |
| 114 | The container port | 2020s | 10 | 3 | 4/4 | 4/6 | 3:39 | 21.4 |
| 115 | The collector’s villa | 2020s | 6 | 3 | 4/4 | 5/6 | 2:11 | 21.5 |
| 116 | The Saint-Nazaire lock | 1943 | 13 | 4 | 4/4 | 4/6 | 3:25 | 13.2 |
| 117 | The water treatment plant | 2020s | 7 | 3 | 2/4 | 2/6 | 3:47 | 21.5 |
| 118 | The Leros wireless | 1943 | 12 | 4 | 4/4 | 4/6 | 4:04 | 23.4 |
| 119 | The Vienna wheel | cold-war | 14 | 5 | 4/4 | 3/6 | 3:08 | 17.8 |
| 120 | The four days | 1943 | 14 | 4 | 4/4 | 5/6 | 4:32 | 23.6 |
| 121 | The boats of the Øresund | 1943 | 14 | 4 | 4/4 | 4/6 | 4:14 | 23.7 |
| 122 | The guns of Syracuse | 1943 | 11 | 4 | 3/4 | 2/6 | 3:59 | 18.8 |
| 123 | The fires of Ploiești | 1943 | 12 | 4 | 4/4 | 2/6 | 4:13 | 18.8 |
| 124 | The road of ice | 1943 | 14 | 4 | 4/4 | 4/6 | 4:39 | 17.0 |
| 125 | The laboratory | 2020s | 11 | 4 | 4/4 | 2/6 | 4:45 | 14.1 |
| 126 | The castle | 1943 | 11 | 3 | 4/4 | 2/6 | 3:35 | 17.5 |
| 127 | The snowbound chalet | 2020s | 11 | 3 | 3/4 | 1/6 | 3:44 | 22.8 |
| 128 | A night at the zoo | 2020s | 18 | 5 | 4/4 | 4/6 | 3:16 | 20.2 |
| 129 | The night of the carnations | cold-war | 14 | 5 | 3/4 | 2/6 | 3:13 | 19.0 |
| 130 | 84, avenue Foch | 1943 | 11 | 4 | 3/4 | 2/6 | 4:35 | 22.2 |
| 131 | Pad number one | cold-war | 17 | 4 | 4/4 | 4/6 | 4:02 | 20.0 |
| 132 | The final | 2020s | 18 | 5 | 4/4 | 3/6 | 3:11 | 23.3 |
| 133 | The Oullins workshops | 1943 | 13 | 4 | 3/4 | 3/6 | 4:36 | 21.7 |
| 134 | The cafés of Trieste | cold-war | 13 | 5 | 3/4 | 0/6 | 3:00 | 25.3 |
| 135 | The mine at the dam | 2020s | 16 | 4 | 3/4 | 2/6 | 3:06 | 21.0 |
| 136 | Pit box seven | 2020s | 18 | 4 | 4/4 | 4/6 | 4:00 | 21.8 |
| 137 | The Babelsberg studio | 1943 | 13 | 5 | 3/4 | 1/6 | 3:47 | 22.5 |
| 138 | The submarine under the ice | cold-war | 17 | 4 | 4/4 | 2/6 | 3:24 | 21.2 |
| 139 | The midnight screening | 2020s | 17 | 4 | 4/4 | 3/6 | 3:59 | 22.1 |
| 140 | The Baltic rockets | 1943 | 12 | 4 | 3/4 | 3/6 | 5:24 | 21.7 |
| 141 | Night call | 2020s | 16 | 5 | 4/4 | 2/6 | 3:53 | 21.1 |
| 142 | The vertical farm | 2020s | 17 | 4 | 3/4 | 3/6 | 3:40 | 27.0 |
| 143 | The abandoned park | 2020s | 17 | 5 | 3/4 | 4/6 | 4:17 | 16.1 |
| 144 | The campus cat | 2020s | 18 | 5 | 3/4 | 2/6 | 2:53 | 23.9 |
| 145 | The crates of the abbey | 1943 | 11 | 5 | 2/4 | 2/6 | 5:05 | 20.5 |
| 146 | The land of a thousand bunkers | cold-war | 14 | 4 | 3/4 | 2/6 | 4:33 | 14.5 |
| 147 | The Vainikkala train | cold-war | 16 | 5 | 4/4 | 2/6 | 4:28 | 24.2 |
| 148 | The reactor | cold-war | 14 | 4 | 3/4 | 3/6 | 5:25 | 17.5 |
| 149 | Pontoon D | 2020s | 17 | 4 | 3/4 | 0/6 | 2:35 | 20.1 |
| 150 | The bar of the Saint George | cold-war | 16 | 4 | 4/4 | 1/6 | 4:06 | 24.2 |
| 151 | The yali on the Bosphorus | cold-war | 14 | 4 | 4/4 | 1/6 | 4:57 | 22.0 |
| 152 | Radio Zanzibar | cold-war | 18 | 6 | 4/4 | 5/6 | 5:45 | 15.7 |
| 153 | The emirate’s water | 2020s | 18 | 4 | 3/4 | 3/6 | 4:09 | 21.2 |
| 154 | The dam | 1943 | 12 | 4 | 3/4 | 2/6 | 5:57 | 16.5 |
| 155 | The jade island | 1943 | 18 | 9 | 4/4 | 6/6 | 6:25 | 23.5 |
| 156 | The glass foundation | 2020s | 19 | 4 | 4/4 | 2/6 | 3:50 | 18.0 |
| 157 | The big tank | 2020s | 18 | 4 | 3/4 | 3/6 | 4:37 | 21.5 |
| 158 | The camp theatre | 1943 | 14 | 4 | 4/4 | 2/6 | 6:15 | 20.6 |
| 159 | The Neretva hospital | 1943 | 15 | 5 | 2/4 | 3/6 | 5:25 | 18.7 |
| 160 | The Cairo tower | cold-war | 16 | 4 | 3/4 | 0/6 | 3:57 | 24.0 |
| 161 | The cranes of Gdansk | cold-war | 17 | 5 | 3/4 | 3/6 | 5:19 | 19.2 |
| 162 | The desert headquarters | 1943 | 17 | 9 | 2/4 | 4/6 | 5:40 | 19.4 |
| 163 | Heavy water | 1943 | 11 | 5 | 4/4 | 3/6 | 8:44 | 17.4 |
| 164 | The underground press | cold-war | 15 | 5 | 3/4 | 1/6 | 5:36 | 22.7 |
| 165 | The data fjord | 2020s | 12 | 4 | 3/4 | 1/6 | 6:49 | 22.7 |
| 166 | The headquarters | cold-war | 18 | 5 | 4/4 | 2/6 | 5:41 | 17.6 |
| 167 | The Bastia maquis | 1943 | 16 | 6 | 4/4 | 2/6 | 6:44 | 17.7 |
| 168 | The glass towers | 2020s | 18 | 7 | 2/2 | – | 6:12 | 19.0 |
| 169 | Where the ocean talks | 2020s | 17 | 4 | 2/4 | 0/6 | 4:27 | 20.2 |
| 170 | The last days of Tunis | 1943 | 18 | 7 | 2/4 | 4/6 | 6:34 | 21.5 |
| 171 | The end of the line | cold-war | 17 | 4 | 2/4 | 1/6 | 5:31 | 16.7 |
| 172 | The Panama locks | cold-war | 18 | 4 | 4/4 | 0/6 | 5:42 | 19.7 |
| 173 | The Berlin tunnel | cold-war | 18 | 5 | 2/4 | 4/6 | 6:52 | 18.1 |
| 174 | The Burma line | 1943 | 16 | 7 | 2/2 | – | 7:41 | 21.2 |
| 175 | The Tehran shredders | cold-war | 17 | 5 | 2/4 | 1/6 | 5:47 | 22.0 |
| 176 | Thirteen days | cold-war | 18 | 9 | 3/4 | 1/6 | 6:02 | 15.3 |
| 177 | The river | cold-war | 18 | 9 | 2/4 | 2/6 | 6:11 | 22.1 |
| 178 | The fortress of Mandalay | 1943 | 16 | 7 | 3/4 | 1/6 | 6:58 | 21.7 |
| 179 | Terminal three | 2020s | 20 | 8 | 2/2 | – | 6:33 | 20.8 |
| 180 | The seed vault | 2020s | 21 | 6 | 4/4 | 3/6 | 6:52 | 18.6 |
| 181 | The megaport | 2020s | 20 | 10 | 2/2 | – | 6:45 | 22.5 |
| 182 | The condor’s nest | cold-war | 18 | 8 | 2/2 | – | 7:32 | 20.3 |
| 183 | The old harbour | 2020s | 20 | 10 | 3/4 | 2/6 | 6:22 | 20.6 |
| 184 | The tanks of Kharkov | 1943 | 17 | 5 | 2/4 | 1/6 | 6:39 | 19.3 |
| 185 | The city under the ice | cold-war | 18 | 6 | 3/4 | 6/6 | 9:44 | 15.4 |
| 186 | The launch window | 2020s | 23 | 6 | 3/4 | 4/6 | 7:19 | 18.5 |
| 187 | The lightest gas | 2020s | 19 | 4 | 3/4 | 1/6 | 7:17 | 18.0 |
| 188 | The drone base | 2020s | 14 | 5 | 4/4 | 1/6 | 9:53 | 18.1 |
| 189 | The Solomon coastwatcher | 1943 | 16 | 6 | 4/4 | 0/6 | 9:34 | 22.8 |
| 190 | The nine arms of the Mekong | cold-war | 18 | 8 | 3/4 | 1/6 | 9:11 | 21.9 |
| 191 | The rust belt | 2020s | 20 | 8 | 1/2 | – | 8:48 | 15.0 |
| 192 | The Woodpecker | cold-war | 20 | 5 | 3/4 | 1/6 | 9:05 | 19.9 |
| 193 | The Kabul palace | cold-war | 19 | 7 | 1/4 | 1/6 | 9:11 | 18.7 |
| 194 | The last ferry | 2020s | 24 | 6 | 2/4 | 0/6 | 9:29 | 23.4 |
| 195 | The island summit | 2020s | 26 | 6 | 2/4 | 0/6 | 9:50 | 16.8 |

Ranks follow these results together with the size of the mission and its number of guards; ten games are too few to separate neighbours. The simulated player foresees the patrols without having to watch them first, so a person takes longer, and a mission it loses often is not proved hard for a person, nor the other way round. It mostly sneaks: stealing uniforms, talking, traps and grenades are left for people to find.
