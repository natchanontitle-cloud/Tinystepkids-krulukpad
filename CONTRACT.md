# ข้อตกลงกลาง Tiny Step Kids (CONTRACT.md)

เวอร์ชัน 1.11 · 19 ธ.ค. 2026
ที่เก็บ: ไฟล์ `CONTRACT.md` ที่โฟลเดอร์บนสุดของ repo `natchanontitle-cloud/Tinystepkids-krulukpad`

ไฟล์นี้เป็นตัวจริงเพียงชุดเดียว ทุกโปรเจกต์ต้องทำตามไฟล์นี้ ได้แก่ เว็บหลัก แบบประเมิน INNR16 และแอปใบงานกับของเล่น

---

## 1. กติกาการแก้ไข

1. ถ้าจะเปลี่ยนอะไรที่หลายโปรเจกต์ใช้ร่วมกัน ให้แก้ไฟล์นี้ก่อนเสมอ แล้วเพิ่มเลขเวอร์ชันและบันทึกไว้ในหัวข้อ 8
2. จากนั้นค่อยไปแก้ทีละโปรเจกต์ตามที่ไฟล์นี้เขียน
3. ถ้าโค้ดในโปรเจกต์ไหนไม่ตรงกับไฟล์นี้ ให้ถือไฟล์นี้เป็นหลัก แล้วแก้โค้ดให้ตรง
4. รูปแบบรหัส เช่น TSK1 และ TSKD1 ห้ามแก้แบบที่ทำให้รหัสเก่าใช้ไม่ได้ ถ้าต้องเปลี่ยนรูปแบบ ให้ออกรหัสรุ่นใหม่ (เช่น TSKD2) และให้แอปรับได้ทั้งรุ่นเก่าและรุ่นใหม่

## 2. หน้าเว็บและที่อยู่

ทุกชิ้นอยู่ใต้โดเมนเดียวกัน `https://natchanontitle-cloud.github.io/` จึงส่งผลต่อกันเองผ่าน localStorage ได้ (ดูหัวข้อ 4) เว้นแต่แอปใบงานที่ยังไม่ได้ย้ายขึ้นมา

| ชิ้น | repo | URL | สถานะ |
|---|---|---|---|
| เว็บหลัก (ประตูหน้า) | Tinystepkids-krulukpad | /Tinystepkids-krulukpad/ | ใช้งานอยู่ |
| แบบประเมินพัฒนาการ | Tinysteptest | /Tinysteptest/ | ใช้งานอยู่ |
| INNR16 | MBTI-TT | /MBTI-TT/ | ใช้งานอยู่ |
| แอปใบงานและของเล่น | Tinystep-toy | /Tinystep-toy/ | ใช้งานอยู่ |

- เว็บหลักเป็นหน้าแรกที่ทุกคนเห็นก่อน ใช้แนะนำสถาบัน มีเมนู "เครื่องมือฟรี" (`#tools`) ที่มีการ์ด 3 ใบ ได้แก่ 1 แบบประเมิน, 2 INNR16 และ 3 ใบงานและของเล่น
- เว็บหลักเป็นศูนย์กลางเดียวสำหรับลูกค้า (ตั้งแต่ v1.6): หน้าแรกมีปุ่มใหญ่ 4 ปุ่ม คือ ทดสอบฟรี, ดูสินค้า, ใบงานและเกม, ปรึกษาครู มีร้านค้า `#shop` ที่อ่านสินค้าจากไฟล์ `products.js` ในโฟลเดอร์บนสุดของ repo นี้
- `products.js` คือรายการสินค้าตัวจริง (นำเข้าจาก PRODUCT SKU.xlsx) ช่องในแต่ละชิ้น: `sku` `name` `type` (book, boardgame, ziplock, worksheet) `name_th` `price` `age_min` `age_max` (ปี) `skills` (FM EF LG LN CR SE) `tags` (`allround`) `img` `hide` และมี `TSK_SHOP.order` เป็นลิงก์แชทของปุ่มสั่งซื้อ
- หลังบ้านของทีมงานอยู่ที่ `/Tinystepkids-krulukpad/#admin` (ลิงก์ "สำหรับทีมงาน" ท้ายหน้า) ใช้ล็อกอินเดียวกับแอดมินแอปใบงาน และตั้งค่า sessionStorage `tsk-admin` ที่แอปใบงานอ่านร่วมกันได้ งานใบงานส่งต่อไปแอปใบงานด้วย `<แอปใบงาน>#adm=<create|library|members|settings|lab>` และแอปใบงานมีปุ่ม "หลังบ้านหลัก" กลับมา
- สินค้าแต่ละชิ้นมีช่อง `sale` บอกวิธีขาย: `ship` ส่งของให้ (ค่าเริ่มต้น), `online` ลูกค้าพิมพ์เองได้หลังเข้าสู่ระบบ (บัญชีของแอปใบงาน) และแอดมินยืนยันการโอนแล้ว ตะกร้าที่มีของ online ต้องเข้าสู่ระบบก่อนสั่ง (ปุ่มไป `<แอปใบงาน>#login&back=hub` แล้วกลับมาที่ `#cart`) คำสั่งซื้อเก็บรหัสสมาชิกในคอลัมน์ `member`, `free` ใช้ฟรี (ลิงก์ไฟล์อยู่ในช่อง `file` ซึ่งทุกคนเห็น) ลิงก์ไฟล์ของ `online` ห้ามอยู่ใน `products.js` ให้เก็บในแท็บ `shop_files` ของชีตเท่านั้น
- ตะกร้าและการสั่งซื้ออยู่ในเว็บหลัก ลูกค้ากรอกชื่อ เบอร์โทร ที่อยู่ (เมื่อมีของต้องส่ง) แนบสลิปได้ และต้องติ๊กยินยอม คำสั่งซื้อส่งไปที่ Apps Script ตัวเดิม (`TSK_SHOP.api`) action `order` แล้วบันทึกในแท็บ `shop_orders` (order_id, date, status, name, phone, contact, address, items JSON, total, note, slip, tracking, updated) สถานะคือ `new` รอตรวจโอน → `paid` → `shipped` หรือ `done` หรือ `cancel`
- ลูกค้าเช็กสถานะด้วย action `myorder` (เลขคำสั่งซื้อ + เลขท้ายเบอร์ 4 ตัว) เห็นลิงก์ไฟล์ออนไลน์เมื่อสถานะเป็น paid ขึ้นไป แอดมินใช้ action `orders` `setorder` `setfile` ซึ่งต้องมี `ADMIN_KEY`
- แก้สินค้าในหลังบ้านจะเก็บไว้ในเครื่องนั้นก่อน (localStorage `tsk-products-v1`) แล้วกด "ส่งขึ้นเว็บ" เพื่อได้ไฟล์ `products.js` ใหม่ไปแทนของเดิมใน repo
- ตรวจก่อนขาย (ตั้งแต่ v1.10): สินค้าใหม่ทุกชิ้น (Worksheet หรือของเล่น) มีช่อง `review` = `wait` (รอครูตรวจ) หรือ `fix` (ส่งกลับแก้ พร้อม `rnote`) และจะไม่ขึ้นร้านค้า หน้าแนะนำสินค้า หรือตะกร้า จนกว่า Admin (ครู) จะติ๊กเช็กลิสต์ครบและกดอนุมัติในแท็บ "ตรวจก่อนขาย" ของหลังบ้าน (`#admin=review`) ทีมงานส่งตรวจได้แต่อนุมัติไม่ได้ ช่อง `samples` เป็นรูปตัวอย่างหน้าแบบฝึกหัด (สูงสุด 6 รูป) ลูกค้าเห็นในหน้ารายละเอียดสินค้า ช่อง `pend` คือรูปตัวอย่างชุดใหม่ของสินค้าที่ขายอยู่แล้ว รออนุมัติก่อนแทนรูปเดิม `rinfo` {by,at,set} คือใครส่งตรวจ `ok` {by,at,note} คือบันทึกการอนุมัติ
- โรงผลิต Worksheet มีปุ่ม "📸 ส่งรูปตัวอย่างให้ครูตรวจ" ถ่ายรูปหน้าแรกของแต่ละเกม (3–4 รูป กว้าง 640px) แล้ววางใน localStorage `tsk-review-v1` [{sku,name,type,samples,by,at,set}] หลังบ้านของเว็บหลักจะรับเข้าคิวตรวจเองตอนเปิด (ต้องอยู่โดเมนเดียวกัน)
- แถบบนของเว็บหลักมีปุ่ม "เข้าสู่ระบบ" ลิงก์ไป `<แอปใบงาน>#login` และปุ่ม "สมัครสมาชิก" ลิงก์ไป `<แอปใบงาน>#signup`
- หน้าแรกของแอปใบงานเป็นหน้าเว็บที่ดูได้โดยไม่ต้องสมัคร มีเกมฝึกทักษะ ชุดตัวอย่าง ของเล่น และสิ่งที่สมาชิกได้ ปุ่ม "ดูชุดใบงานทั้งหมด" เข้าดูแบบผู้เยี่ยมชมได้
- ต้องสมัครเฉพาะตอนซื้อชุด เพิ่มโปรไฟล์ลูก หรือพิมพ์ใบงาน กล่องล็อกอินเป็นหน้าต่างลอย ถ้าเปิดด้วย `#login` หรือ `#signup` หน้าต่างนี้จะเปิดขึ้นเลย
- Coding & Thinking Lab อยู่ในแอปใบงาน เปิดตรงได้ที่ `/Tinystep-toy/#lab` ดูได้โดยไม่ต้องสมัคร ข้อมูลการฝึกแยกจากผลประเมิน
- แบบประเมินและ INNR16 ต้องมีค่าคงที่ `TSK_APP` ซึ่งเก็บ URL ของแอปใบงาน ถ้าค่านี้ว่าง ให้แสดงแค่รหัส

## 3. รูปแบบรหัส

รหัสทุกแบบมีแค่คะแนน ไม่มีชื่อเด็ก อีเมล หรือวันเกิด

### 3.1 TSKD1: รหัสทักษะจากแบบประเมิน

```
TSKD1.<ที่มา>.<FM>-<EF>-<LG>-<LN>-<CR>-<SE>
```

- คะแนนแต่ละช่องเป็นจำนวนเต็ม 0–100 ยิ่งมากยิ่งดี ช่องที่ไม่ได้วัดให้ใส่ `x`
- ที่มาใช้ได้: `dspm` `asq3` `muef` `brief2` `sdq`
- ตัวอย่าง: `TSKD1.asq3.70-x-60-55-x-80`
- Regex: `/TSKD1\.([a-z0-9]{2,8})\.((?:\d{1,3}|x)(?:-(?:\d{1,3}|x)){5})/i`

ตารางแปลงคะแนนแต่ละด้านเป็นแกน (ทุกค่าคิดเป็นสัดส่วน 0–1 ก่อนคูณ 100)

| ที่มา | FM | EF | LG | LN | CR | SE |
|---|---|---|---|---|---|---|
| dspm | กล้ามเนื้อเล็ก | x | x | ค่าเฉลี่ยของเข้าใจภาษากับการพูด | x | สังคม |
| asq3 | กล้ามเนื้อเล็ก | x | แก้ปัญหา | สื่อสาร | x | สังคม |
| muef / brief2 | x | 1 − ค่าเฉลี่ยความกังวลของ 5 ด้าน | x | x | x | x |
| sdq | x | x | x | x | x | ค่าเฉลี่ยของ (พฤติกรรมบวก) กับ (1 − ด้านเพื่อน) |

ความหมายของแกน: FM กล้ามเนื้อมัดเล็ก, EF การคิดเชิงบริหาร, LG ตรรกะและคณิต, LN ภาษา, CR ความคิดสร้างสรรค์, SE อารมณ์และสังคม
(ความหมายของ LG และ LN ยังรอ Nat ยืนยัน)

### 3.2 TSK1: รหัสสไตล์การเล่นจาก INNR16 โหมดลูก

```
TSK1.<ช่วงอายุ>.<act>-<ada>-<emo>-<sen>-<soc>-<per>
```

- ช่วงอายุ: a 0–2, b 3–5, c 6–9, d 10–12, e 13–15, f 16–18
- คะแนนแต่ละด้าน 0–100 ด้านที่ไม่มีให้ใส่ `x` (ช่วง a ไม่มี `per`)
- ตัวอย่าง: `TSK1.b.78-35-70-30-25-38`
- Regex: `/TSK1\.([a-f])\.((?:\d{1,3}|x)(?:-(?:\d{1,3}|x)){5})/i`
- รหัสนี้บอกนิสัยพื้นฐาน ไม่ได้บอกทักษะ ห้ามเอาไปแทนเรดาร์ทักษะ ให้ใช้ปรับน้ำหนักการแนะนำของเล่นและขนาดชุดใบงานเท่านั้น

### 3.3 รหัสสมาชิกและรหัสลูก

- รหัสสมาชิก: `TSK-` ตามด้วยตัวเลข 6 หลัก ได้มาจากแฮชของอีเมล
- รหัสลูก: `<รหัสสมาชิก>-C<ลำดับ>` เช่น `TSK-000123-C1`
- ลายน้ำบนใบงานใช้รหัสสมาชิก ไม่ใช้ชื่อ

### 3.4 รหัสคุยต่อในแชท TSKC1 (Tiny Smart ใน LINE และ Messenger)

`TSKC1.<ที่มา>.<อายุ>.<เพศ>.<ทักษะ 6 ค่า>.<นิสัย 6 ค่า>` เช่น `TSKC1.t.m54.b.40-25-70-x-60-80.x`

- ที่มา: `t` แบบประเมิน, `i` INNR16, `s` เว็บหลัก
- อายุ: `m` ตามด้วยจำนวนเดือน (เช่น `m54` = 4 ปีครึ่ง) หรือ `x` ถ้าไม่รู้
- เพศ: `b` `g` หรือ `x` ใช้เลือกคำเรียกเท่านั้น
- ทักษะ: FM-EF-LG-LN-CR-SE ค่า 0–100 ช่องที่ไม่มีใส่ `x` ทั้งชุดไม่มีใส่ `x`
- นิสัย (INNR16 โหมดลูก): act-ada-emo-sen-soc-per ค่า 0–100 หรือ `x`
- ไม่มีชื่อเด็ก ไม่มีผลคัดกรอง (หัวข้อ 6) สร้างโดย `ai.js` (`TSK_AI.handoff.code()`) ปุ่ม LINE / Messenger ใต้ผลและในแชทเว็บ
- LINE: `https://line.me/R/oaMessage/<LINE OA ID>/?<ข้อความ>` (ตั้ง LINE OA ID ในหลังบ้าน > ตั้งค่าร้าน แล้วส่งขึ้นเว็บ ถ้ายังไม่ตั้ง ปุ่มจะคัดลอกข้อความแล้วเปิดลิงก์เพิ่มเพื่อนเดิม)
- Messenger: `https://m.me/<เพจ>?ref=<TSKC1>&text=<ข้อความ>`
- **โหมดเลือกของ `TSK_SHOP.picks`:** `both` (ค่าเริ่ม, Nat เลือก 19 ธ.ค.) ผู้ปกครองเห็นของแนะนำเรียงอันดับ 1-2-3 ทันที (ของเล่น และ Worksheet แยกกัน มีเหตุผลเป็นภาษาคน) + ชุดเริ่มต้นใส่ตะกร้าทีเดียว + สินค้าแนะนำเพิ่มเติม และ Tiny Smart ยังส่งรายงานให้แอดมินด้วย · `admin` ผู้ปกครองไม่เห็นสินค้าจนแอดมินเลือกส่ง · `ai` ไม่มีรายงาน หน้าผลและแชทแสดง "Tiny Smart ทำอะไรไปบ้าง" เป็นขั้นตอนภาษาคน
- **รายงานให้แอดมิน:** Tiny Smart ถามต่อ (แบบที่อยากได้ สิ่งที่น้องชอบ) แล้วส่งรายงาน `TSKR-xxxxxx` เข้าแท็บชีต `ai_reports` (action `report` สาธารณะ มีโควตาต่อวัน ลบเบอร์/อีเมล) แอดมินเปิดใน `#admin` > รายงาน AI (`reports`, `setreport` ต้องมี ADMIN_KEY) เลือกสินค้าแล้วส่งเข้าแชทผ่าน Worker `/push` ที่อยู่ตอบกลับ (rt) เข้ารหัสโดย Worker ชีตไม่เก็บไอดี LINE/Facebook ตรงๆ ตั้ง `TSK_SHOP.picks='ai'` ถ้าอยากให้ AI ส่งของเองแบบเดิม
- บอท: Cloudflare Worker `bot/worker.js` ตรวจลายเซ็น LINE / Meta แล้วส่ง `{action:'bot'}` ไป Apps Script (`bot/tiny-smart-bot.gs`) ซึ่งโหลด `products.js` `recs.js` `ai.js` ของเว็บหลักมารันสมองเดียวกับแชทเว็บ (`TSK_AI.core`) ไอดีผู้ใช้ถูกแฮชก่อนถึง Apps Script สถานะแชทเก็บใน Cache 6 ชั่วโมงเท่านั้น ไม่ลงชีต

## 4. การส่งต่อผลระหว่างหน้า

มี 3 ทาง ทุกหน้าต้องรองรับครบ

1. **คัดลอกและวาง:** หน้าผลแสดงรหัสในช่องที่กดแล้วคัดลอกได้ ส่วนแอปใบงานมีช่องให้วางรหัส ซึ่งรับได้ทั้ง TSK1 และ TSKD1
2. **ลิงก์:** `<TSK_APP>#dev=<TSKD1…>` และ `<TSK_APP>#innr=<TSK1…>`
3. **localStorage ชื่อ `tsk-hub`:** ใช้ได้เฉพาะเมื่อทุกหน้าอยู่โดเมนเดียวกัน

```json
{
  "v": 1,
  "dev":    { "<ที่มา>": { "code": "TSKD1…", "at": 1797136027080 } },
  "temper": { "code": "TSK1…", "at": 1797135967908 }
}
```

- ผู้เขียน: แบบประเมินเขียน `dev[ที่มา]` ส่วน INNR16 เขียน `temper` ให้อ่านค่าเดิมก่อน แล้วรวมค่าใหม่เข้าไป ห้ามเขียนทับทั้งก้อน
- ผู้อ่าน: แอปใบงานอ่านค่าตอนเปิดหน้า แล้วนำมาใช้เฉพาะรายการที่ `at` ใหม่กว่าครั้งล่าสุดที่เคยอ่าน
- ห้ามเก็บข้อมูลอื่นนอกจากนี้ใน `tsk-hub`

## 5. Google Sheet กลาง

ใช้ชีตเดียว และ Apps Script web app ตัวเดียว ส่งข้อมูลแบบ `POST` ด้วย body JSON และ `Content-Type: text/plain`

| แท็บ | คอลัมน์ | ใครเขียน |
|---|---|---|
| members | date, member, email (แฮช SHA-256 โดยค่าเริ่มต้น), signup_at | แอปใบงาน |
| children | date, member, child_ref, nickname*, birth_month*, consent_at, event, code, scores | แอปใบงาน |
| sent | date, member, child_ref, set_id, level, seed, pages, price | แอปใบงาน |
| images | date, provider, model, theme, name, prompt, file_id, status | Apps Script (คลังรูป AI) |
| orders | date, member, child_ref, items (`set:<id>` หรือ `toy:<sku>` คั่นด้วย `\|`), total | แอปใบงาน (ตอนกดคัดลอกข้อความสั่งซื้อ) |
| lab_progress | date, member, child_ref, activity (skill/integ/grand/game/book), item_id, level (easy/medium/hard), score, max, stars, hints, seconds, lab_version | Coding & Thinking Lab ในแอปใบงาน (เฉพาะสมาชิกที่เข้าสู่ระบบ) แยกจากข้อมูลประเมินพัฒนาการ |

\* แอดมินปิดการเก็บได้

ค่า `event` ในแท็บ children ใช้ได้ 4 แบบ
- `free_check` คู่กับ `scores` (1–5 คั่นด้วย `|`)
- `innr16_temperament` คู่กับ `code`
- `dev_check_<ที่มา>` คู่กับ `code`
- ว่าง ใช้กับแถวโปรไฟล์

ความลับ:
- `SECRET` ใช้กับการบันทึกทั่วไป
- `ADMIN_KEY` ใช้กับการสร้างรูป AI แยกจาก SECRET
- คีย์ API ทั้งหมดเก็บใน Script Properties เท่านั้น ห้ามอยู่ในหน้าเว็บ

ห้ามบันทึกรหัสผ่านลงชีตไม่ว่ากรณีไหน

## 6. PDPA และข้อมูลเด็ก

- เก็บข้อมูลเด็กให้น้อยที่สุด: ชื่อเล่น เดือนปีเกิด และวันที่ผู้ปกครองยินยอม ผู้ปกครองต้องลบข้อมูลได้
- **ห้ามส่งออกจากหน้าแบบประเมินเด็ดขาด:** ผลคัดกรอง ADHD, ออทิสติก, Attachment, สุขภาพใจพ่อแม่ (PHQ-9/GAD-7 รวมถึงข้อเรื่องทำร้ายตัวเอง) และการทำงานของครอบครัว ผลเหล่านี้ห้ามอยู่ในรหัส ใน `tsk-hub` ในชีต หรือในลิงก์
- สิ่งที่ส่งออกได้มีแค่รหัส TSKD1, TSK1 และ TSKC1 (ซึ่งมีแค่คะแนนทักษะ นิสัย และอายุ)
- ถ้าผลน่าห่วง ให้พาผู้ปกครองไปปรึกษาทีม (LINE หรือ Messenger) ไม่ใช่พาไปหน้าร้านค้า
- ของขวัญหรือของเล่นที่แนะนำต้องมีข้อความกำกับว่า "ไม่ใช่การวินิจฉัยหรือการรักษา"
- เด็กจะไม่ได้รับไทป์ INNR16 ในงานของเด็กให้ใช้สัตว์ Tiny Step Kids เท่านั้น

## 7. แบรนด์

- โทนสีขาวกับฟ้าอ่อน ไล่สีหัวเว็บ `#AEE6F5 → #d4f0ff → #fef9ff` ปุ่มสีม่วง `#8B5CF6` ทรงแคปซูล การ์ดมุมโค้ง 24 ขอบสี `#e8f4fd`
- ฟอนต์ Nunito และ Fredoka One และบังคับใช้โหมดสว่าง (light color-scheme)
- หัวใบงานใช้โลโก้วงกลม Tiny Step Kids เต็มวง ไม่ตัดขอบ
- โลโก้ Basic Skill ใช้ได้เฉพาะหน้าแอดมิน จนกว่าจะยืนยันสิทธิ์การใช้แบรนด์

## 8. บันทึกการเปลี่ยนแปลง

| เวอร์ชัน | วันที่ | เปลี่ยนอะไร |
|---|---|---|
| 1.0 | 2026-12-13 | ฉบับแรก |
| 1.1 | 2026-12-13 | INNR16 ใช้ repo MBTI-TT และ URL /MBTI-TT/ |
| 1.2 | 2026-12-13 | เว็บหลักเป็นหน้าแรก มีปุ่มเข้าสู่ระบบและสมัครสมาชิก แอปใบงานต้องสมัครก่อนใช้ |
| 1.2 | 2026-12-13 | เพิ่มแท็บ orders ในชีต |
| 1.3 | 2026-12-13 | แอปใบงานกลับมาให้ดูได้โดยไม่สมัคร สมัครเฉพาะตอนซื้อ เพิ่มโปรไฟล์ลูก หรือพิมพ์ |
| 1.4 | 2026-12-13 | ขึ้นเว็บจริง แอปใบงานอยู่ที่ repo Tinystep-toy ใช้ Google Sheet เป็นหลังบ้าน |
| 1.5 | 2026-12-13 | เพิ่ม Coding & Thinking Lab (`/Tinystep-toy/#lab`) และแท็บ lab_progress ในชีต |
| 1.6 | 2026-12-14 | เว็บหลักเป็นศูนย์กลาง: ร้านค้า `#shop` จาก `products.js` (102 SKU) และหลังบ้าน `#admin` ที่ลิงก์ไปแอปใบงานด้วย `#adm=` ตะกร้า สั่งซื้อพร้อมที่อยู่และสลิป แท็บชีต `shop_orders` และ `shop_files` วิธีขาย ship/online/free |
| 1.7 | 2026-12-19 | แชท "ครูลูกปัท AI" (`ai.js` ในเว็บหลัก) ฝังในทุกเว็บที่โหลด `recs.js` อ่านผลที่หน้าแสดงอยู่ แล้วแนะนำสินค้าในร้าน LLM ผ่าน Apps Script action `chat` (ไม่มีรหัสในหน้าเว็บ) ไม่มีก็ใช้โหมดกฎ |
| 1.9 | 2026-12-19 | Tiny Smart คุยต่อใน LINE OA และ Messenger: รหัส `TSKC1` (หัวข้อ 3.4) ปุ่มใต้ผล บอท `bot/` (Worker + Apps Script action `bot`) ใช้สมองเดียวกับแชทเว็บ คำว่า "คุยกับครู" ให้บอทเงียบ 12 ชั่วโมงให้ครูตอบเอง แอดมินเลือกของจากรายงาน AI (แท็บ `ai_reports`) แล้วส่งเข้าแชท |
| 1.8 | 2026-12-19 | ผู้ปกครองขอ Worksheet เฉพาะลูกได้อย่างเดียว (สร้างเองไม่ได้): แชทส่งรหัส `TSKW1.<อายุ>.<ทักษะ>.<ธีม>.<id>` เข้าแท็บ `ws_requests` (action `wsreq`) แอดมินเปิด ตรวจตัวอย่าง อนุมัติในโรงผลิต (`wsreqs`, `setwsreq` ต้องมี ADMIN_KEY) |
| 1.10 | 2026-12-19 | ตรวจก่อนขาย: สินค้าใหม่มีรูปตัวอย่าง (`samples`) และต้องผ่าน Admin (ครู) ในแท็บ `#admin=review` ก่อนขึ้นร้าน ช่อง `review` `rnote` `pend` `rinfo` `ok` และคิว localStorage `tsk-review-v1` จากโรงผลิต |
| 1.11 | 2026-12-19 | เครื่องมือ AI ของแอดมิน: รูปการ์ตูน ผู้ช่วยออกแบบ Worksheet และรายงานผู้ปกครองใช้ Apps Script ของ AI (`TSK_SHOP.ai`, `llm-gateway.gs` action `llm` + `kind:'image'`/`'ping'`, รหัส AGENT_KEY) Worksheet ที่ AI ร่าง 1 ชุด = 1 เกม รหัสร่าง `AI-<เกม>-<ระดับ><อายุ>` ส่งเข้า ตรวจก่อนขาย เสมอ ถ้าผลแบบประเมินไม่มีสินค้าที่ตรง `recs.js` ส่งคำขอ `wsreq` อัตโนมัติ (site `auto`, note ขึ้นต้น `AUTO`) |

---

## English summary

This file is the single source of truth shared by four projects: the main website, the assessment, INNR16, and the worksheet/toy app. It lives at the root of `natchanontitle-cloud/Tinystepkids-krulukpad`. Pages: website /Tinystepkids-krulukpad/, assessment /Tinysteptest/, INNR16 /MBTI-TT/, worksheet app /Tinystep-toy/ (planned), all under natchanontitle-cloud.github.io.

- **Change rule.** Update this file first, bump the version and add a changelog row. Then update each project to match. If code disagrees with this file, the file wins. Never change a code format in a way that breaks old codes; issue a new version (e.g. TSKD2) and accept both.
- **Codes.** Codes never contain names, emails or birth dates.
  - `TSKD1.<src>.<FM-EF-LG-LN-CR-SE>`: skills, 0–100, `x` = not measured. Sources are dspm, asq3, muef, brief2 and sdq, with the mapping table in 3.1.
  - `TSK1.<band a–f>.<act-ada-emo-sen-soc-per>`: temperament, 0–100. It adjusts toy weights and set size only. Never use it as the skill radar.
- **Hub (v1.6).** The main site is the one place customers use: quick-start tiles, a shop at `#shop` read from `products.js` (repo root, 102 SKUs from PRODUCT SKU.xlsx), and a staff back office at `#admin` with the same admin login. It hands worksheet work to `<app>#adm=<create|library|members|settings|lab>` and shares the sessionStorage key `tsk-admin`. Product edits stay on the admin device (`tsk-products-v1`) until exported as a new `products.js`. Each product has `sale`: ship (default), online (unlocked after admin confirms payment; file links live only in Sheet tab `shop_files`) or free. Checkout posts action `order` to the same Apps Script, tab `shop_orders`, statuses new → paid → shipped/done/cancel; customers check with `myorder` (order id + last 4 phone digits); `orders`, `setorder`, `setfile` need `ADMIN_KEY`.
- **Check before sale (v1.10).** Every new product (Worksheet or toy) carries `review` = `wait` or `fix` (with `rnote`) and stays out of the shop, recommendations and cart until Admin (the teacher, owner login only) ticks the checklist and approves in back-office tab `#admin=review`. `samples` = up to 6 sample page pictures, shown to customers in the product popup; `pend` = new samples for a live product awaiting approval; `rinfo` {by,at,set} who submitted; `ok` {by,at,note} approval record. The Worksheet studio button "Send sample pictures for teacher check" captures the first page of each game (640px) into localStorage `tsk-review-v1` [{sku,name,type,samples,by,at,set}], which the back office picks up (same origin).
- **Entry.** The hub website is the first page. Its header has Log in and Sign up buttons that open `<app>#login` and `<app>#signup`. Guests can browse the app's landing page and sets. An account is needed only to buy, add a child profile, or print.
- **Hand-off.** There are three paths:
  - Copy and paste the code.
  - Use the link hash `#dev=` or `#innr=`.
  - Use the same-origin localStorage key `tsk-hub` (`{v, dev:{src:{code,at}}, temper:{code,at}}`). Writers merge, never overwrite. The reader applies only entries newer than the last one it read.
- **Sheet.** One Google Sheet, written through one Apps Script web app.
  - Tabs are members, children, sent and images, with the columns in section 5.
  - Email is SHA-256 hashed by default. Passwords are never stored.
  - API keys live in Script Properties only. `ADMIN_KEY` is separate from `SECRET`.
- **PDPA.** Screening results never leave the assessment page: ADHD, autism, attachment, parent mental health (including the self-harm item) and family functioning. Only TSKD1 and TSK1 codes may leave it. Worrying results route to the team, not the shop. Gift suggestions carry a "not a diagnosis" note. Children never get INNR16 types.
- **AI helper (v1.7).** `ai.js` (repo root) is the shared "ครูลูกปัท AI" chat. `recs.js` loads it on every page that loads recs.js (shop, Tinysteptest, MBTI-TT); a page can skip it with `window.TSK_AI_OFF=true`. It reads only what the page passed to `TSK_RECS.mount` (skill scores, INNR16 temperament, age) plus `tsk-kid`; screening results never reach it. Code asks for age and goal first, `TSK_RECS.pick` makes the candidate list, and the LLM may only choose from that list. LLM calls go to the shop Apps Script as `{action:'chat',...}` (Script Properties `AI_PUBLIC=on`, `CHAT_PROVIDER`, `CHAT_DAILY_LIMIT`); without it the chat runs on rules. Cards link to `HUB#p=SKU` and write `tsk-cart-v1`.
- **Tiny Smart (v1.8).** The parent chat in `ai.js` is called **Tiny Smart**. It also answers course questions from the `COURSES` table in `ai.js`: consultation 1.5 h 2,000 baht; group course 15 sessions 16,500 baht (max 3 children); one-to-one course 15 sessions 22,500 baht. Booking goes to Messenger (`TSK_SHOP.order`). Course answers always come from the table, never from the LLM; the LLM also receives `courses` so it never invents a price. Change prices in `ai.js` and here together.
- **Tiny Smart extras (v1.8).** Recommendations never come back empty (`recs.js` widens the age window, ages above 18 are read as months). Worries such as light or sound sensitivity, late talking or trouble with numbers get a gentle note (see a doctor, low-glare play), never a diagnosis. Parents can type their INNR16 types (e.g. "พ่อ ESTJ แม่ INFP") to get rules-based tips for talking with their child (parent type × child temperament) and with each other (parent × parent). The back office `#admin` Workspace has an AI box: Find opens Tiny Smart, Make opens `Tinystep-toy/#adm=create&ai=<text>` where the admin agent starts with that text.
- **Chat handoff (v1.9).** Under every result (and in the web chat) parents can tap LINE or Messenger to carry on with Tiny Smart there. The message carries `TSKC1.<t|i|s>.<m<months>|x>.<b|g|x>.<FM..SE 0-100|x>.<act..per 0-100|x>` (no name, no screening). LINE uses `line.me/R/oaMessage/<TSK_SHOP.line>/?text`, Messenger `m.me/<page>?ref=<code>&text=`. `bot/worker.js` (Cloudflare Worker) verifies `x-line-signature` / `x-hub-signature-256`, hashes the user id, and posts `{action:'bot',key:BOT_KEY,ch,uid,text,ref}` to the shop Apps Script. `bot/tiny-smart-bot.gs` loads this repo's `products.js`, `recs.js` and `ai.js` and runs `TSK_AI.core` headless (`window.TSK_AI_HEADLESS`), so web, LINE and Messenger share one brain; the LLM step is the same `chat_`. State lives in CacheService for 6 h only. **Admin picks (default):** the chat asks two more things (kind, what the child loves), then writes a `TSKR-XXXXXX` report (summary, parent's words with phone/e-mail stripped, 8-item shortlist, 3 AI ticks, AI draft) to Sheet tab `ai_reports` (`report` public + daily limit; `reports`/`setreport` ADMIN_KEY). The admin picks in `#admin` > AI reports and sends; Apps Script posts to Worker `/push` with the Worker-encrypted reply address `rt`. `TSK_SHOP.picks='ai'` restores direct picks. "คุยกับครู" mutes the bot for 12 h so staff answer by hand; "Tiny Smart" wakes it.
- **Worksheet requests (v1.8).** Parents can only request a custom Worksheet; they can never create one. The chat builds `TSKW1.<age>.<skills FM-EF…|ALL>.<theme>.<id>` (no child name) and posts `{action:'wsreq',code,site,note}` (public, daily limit, phone/email stripped) to Sheet tab `ws_requests` (status pending), or hands the code over in Messenger when there is no Apps Script. The admin agent in the Tinystep-toy studio lists the queue (`wsreqs`, ADMIN_KEY), previews the AI draft, and approves or rejects (`setwsreq`). Approval puts the code in the studio's customer box; the admin makes the set and delivers it.
- **Admin AI tools (v1.11).** Cartoon pictures, the Worksheet designer and parent reports call the AI Apps Script (`TSK_SHOP.ai`, `llm-gateway.gs`) with action `llm` and AGENT_KEY; `kind:'image'` returns one picture (base64, Gemini `gemini-3.1-flash-image` by default), `kind:'ping'` checks the link, `provider:'auto'` = CHAT_PROVIDER. Each AI-drafted Worksheet holds one game; its draft SKU is `AI-<GAME>-<E|M|H><age>` and it always goes through Check before sale. When a test result has real skill scores but no in-age product trains the weakest skill (score 4+), `recs.js` files an automatic request (`wsreq`, site `auto`, note starting `AUTO`, once per device per age+skills for 14 days) and tells the parent.

---

## ข้อความสำหรับวางในคำสั่งของแต่ละโปรเจกต์ (Project instructions)

**ทุกโปรเจกต์ (วางบรรทัดนี้ก่อน)**
```
ข้อตกลงกลางของ Tiny Step Kids อยู่ที่ https://raw.githubusercontent.com/natchanontitle-cloud/Tinystepkids-krulukpad/main/CONTRACT.md
อ่านก่อนเริ่มงานทุกครั้ง ถ้างานนี้ต้องเปลี่ยนรหัส การส่งต่อ ชีต หรือกฎ PDPA ให้เสนอแก้ CONTRACT.md ก่อน แล้วค่อยแก้โค้ด ถ้าโค้ดขัดกับไฟล์นี้ ให้ถือไฟล์นี้เป็นหลัก
```

**เว็บหลัก**
```
หน้านี้เป็นประตูหน้า ต้องมีเมนู #tools ที่มีการ์ด 3 ใบ (แบบประเมิน, INNR16, ใบงานและของเล่น) ตามหัวข้อ 2 ของ CONTRACT.md และใช้แบรนด์ตามหัวข้อ 7
```

**แบบประเมิน (Tinysteptest)**
```
หน้าผลต้องสร้างรหัส TSKD1 ตามหัวข้อ 3.1 และเขียน tsk-hub.dev ตามหัวข้อ 4 ห้ามส่งผลคัดกรองออกนอกหน้า (หัวข้อ 6) และของขวัญที่แนะนำต้องมีข้อความว่าไม่ใช่การวินิจฉัย
```

**INNR16 (repo MBTI-TT)**
```
หน้าผลโหมดลูกต้องแสดงรหัส TSK1 ตามหัวข้อ 3.2 และเขียน tsk-hub.temper ตามหัวข้อ 4 เด็กจะไม่ได้รับไทป์ INNR16
```

**แอปใบงานและของเล่น**
```
รับรหัส TSK1 และ TSKD1 ได้ทั้ง 3 ทางตามหัวข้อ 4 และบันทึกลงชีตตามหัวข้อ 5 TSK1 ใช้ปรับน้ำหนักเท่านั้น ไม่ใช่เรดาร์ทักษะ
```
