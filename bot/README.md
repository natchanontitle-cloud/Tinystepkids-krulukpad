# Tiny Smart ใน LINE และ Messenger

ผู้ปกครองทำแบบประเมินหรือ INNR16 เสร็จ แล้วกดปุ่ม **LINE** หรือ **Messenger** ใต้ผล (หรือในแชท Tiny Smart บนเว็บ)
ข้อความที่ส่งเข้าแชทจะมีรหัส `TSKC1…` (อายุ คะแนนทักษะ นิสัยการเล่น ไม่มีชื่อเด็ก ไม่มีผลคัดกรอง)
บอทอ่านรหัส แล้วคุยต่อเหมือนแชทบนเว็บ: ถามต่อ (อายุ อยากเสริมด้านไหน อยากได้แบบหนังสือ/บอร์ดเกม/ชุดกิจกรรม น้องชอบอะไร)
แล้วแสดงของแนะนำเรียงอันดับให้สั่งได้ทันที และ **ส่งรายงานให้แอดมิน** ตามต่อหรือเลือกเพิ่มให้ในแชท ตอบเรื่องคอร์สและราคา ขอ Worksheet เฉพาะลูก และแนะนำวิธีคุยกับลูกตาม type พ่อแม่ได้เหมือนเดิม

## แอดมินเลือกของ (รายงาน AI)

1. Tiny Smart ถามครบแล้ว เขียนรายงานลงแท็บ `ai_reports` ในชีต: สรุปเด็ก (อายุ คะแนน นิสัย เรื่องที่อยากเสริม แบบที่อยากได้ สิ่งที่น้องชอบ)
   สิ่งที่ผู้ปกครองพิมพ์ (ลบเบอร์โทรและอีเมลออกแล้ว) รายการสินค้าที่ AI คัดมา 8 ชิ้น พร้อมติ๊ก 3 ชิ้นที่ AI แนะนำ และข้อความที่ AI ร่างไว้
2. ผู้ปกครองได้ข้อความ "ส่งข้อมูลให้ครูแล้ว รหัส TSKR-xxxxxx" ถ้าคุยบนเว็บ จะมีปุ่ม LINE / Messenger ให้กดเพื่อรับคำตอบในแชท
3. แอดมินเปิด `#admin` > **🤖 รายงาน AI** (ใส่ ADMIN_KEY) ติ๊ก/เอาออก หรือค้นหาสินค้าอื่นเพิ่ม (สูงสุด 6 ชิ้น) แก้ข้อความ แล้วกด
   **ส่งเข้าแชท LINE / Messenger** ระบบจะส่งข้อความ + การ์ดสินค้าเข้าแชทผู้ปกครองทันที แล้วบอทเงียบ 12 ชั่วโมงให้ครูคุยต่อเอง
   ถ้าผู้ปกครองยังไม่ได้เข้า LINE / Messenger ปุ่มจะเป็น **คัดลอกข้อความ** ไว้วางตอบในกล่องข้อความเอง
4. ผู้ปกครองพิมพ์เล่าเพิ่ม รายงานเดิมจะอัปเดตและกลับมาอยู่ในรายการ "รอเลือกของ"
5. โหมดเริ่มต้น (`both`): ผู้ปกครองเห็นของแนะนำเรียงอันดับทันที และแอดมินได้รายงานด้วย
   เปลี่ยนได้ใน `TSK_SHOP.picks` ของ `products.js`: `"admin"` = รอแอดมินเลือกอย่างเดียว, `"ai"` = AI แนะนำอย่างเดียว ไม่มีรายงาน

หมายเหตุค่าใช้จ่าย: ข้อความที่แอดมินส่งเข้า LINE เป็น push message ซึ่ง **นับโควตา** ข้อความรายเดือนของ LINE OA (ข้อความที่บอทตอบกลับไม่นับ)
Messenger ส่งได้ภายใน 24 ชั่วโมงหลังผู้ปกครองทักล่าสุด เกินนั้นต้องมีสิทธิ์ HUMAN_AGENT (7 วัน) จาก Meta ไม่งั้นระบบจะคัดลอกข้อความให้แทน

```
หน้าผล ──ปุ่ม LINE / Messenger──▶ แชทของร้าน ──webhook──▶ Cloudflare Worker (worker.js)
                                                        ตรวจลายเซ็น LINE / Meta, แฮชไอดีผู้ใช้
                                                              │ {action:'bot'}
                                                              ▼
                                         Apps Script ของร้าน (tiny-smart-bot.gs + llm-gateway.gs)
                                         โหลด products.js + recs.js + ai.js จากเว็บหลัก = สมองเดียวกับแชทเว็บ
                                         LLM (ถ้าเปิด AI_PUBLIC) เลือกได้เฉพาะสินค้าที่โค้ดคัดมา
```

- ทำไมต้องมี Worker: LINE และ Meta เซ็นทุก webhook ไว้ใน header แต่ Apps Script อ่าน header ไม่ได้ จึงตรวจไม่ได้ว่าเป็น LINE/Meta จริง Worker ฟรีพอ (วันละ 100,000 ครั้ง)
- ตอบกลับด้วย reply message ของ LINE ไม่นับโควตาข้อความรายเดือน
- ผู้ปกครองพิมพ์ **"คุยกับครู"** บอทจะเงียบ 12 ชั่วโมงให้ทีมตอบเอง พิมพ์ **"Tiny Smart"** เมื่ออยากให้บอทกลับมา
- สถานะแชทอยู่ใน Cache ของ Apps Script 6 ชั่วโมงแล้วหายไป ไม่ลงชีต (ยกเว้นคำขอ Worksheet ที่ลงแท็บ `ws_requests` เหมือนเดิม)

## ขั้นที่ 1 · Apps Script (ทำครั้งเดียว ประมาณ 10 นาที)

1. เปิด Apps Script ของร้าน (ตัวเดียวกับที่ใช้รับออเดอร์) ต้องมี `llm-gateway.gs` อยู่แล้ว
2. เพิ่มไฟล์ใหม่ชื่อ `tiny-smart-bot` วางโค้ดจาก `bot/tiny-smart-bot.gs`
3. ใน `doPost(e)` ใต้บรรทัด `action === 'chat'` เพิ่ม 4 บรรทัด
   `if (b.action === 'bot') return out_(bot_(b));`
   `if (b.action === 'report') return out_(report_(b));`
   `if (b.action === 'reports') return out_(reports_(b));`
   `if (b.action === 'setreport') return out_(setreport_(b));`
4. Project Settings > Script Properties เพิ่ม `BOT_KEY` = ข้อความสุ่มยาวๆ (อย่างน้อย 32 ตัว ห้ามซ้ำกับ ADMIN_KEY / AGENT_KEY)
   ถ้าอยากให้ AI ช่วยเขียนคำตอบ ต้องมี `AI_PUBLIC=on`, `CHAT_PROVIDER` และคีย์ LLM ตามที่ `llm-gateway.gs` บอก ไม่มีก็ตอบด้วยโหมดกฎ
   หลังสร้าง Worker แล้ว เพิ่ม `WORKER_URL` = ลิงก์ Worker (ให้ปุ่ม "ส่งเข้าแชท" ทำงาน)
5. Deploy > Manage deployments > แก้ไข > Version: New version > Deploy (ลิงก์ /exec เดิม)

## ขั้นที่ 2 · Cloudflare Worker (ฟรี)

1. สมัคร https://dash.cloudflare.com > Workers & Pages > Create > Worker > ตั้งชื่อเช่น `tiny-smart` > Deploy
2. Edit code > ลบโค้ดเดิม วางโค้ดจาก `bot/worker.js` > Deploy
3. Settings > Variables and Secrets > Add (เลือก Secret ทุกตัว)
   - `GAS_URL` ลิงก์ /exec ของ Apps Script
   - `BOT_KEY` ค่าเดียวกับใน Script Properties
4. จดลิงก์ Worker เช่น `https://tiny-smart.<ชื่อ>.workers.dev`

## ขั้นที่ 3 · LINE OA

1. LINE Official Account Manager > ตั้งค่า > Messaging API > เปิดใช้ (ระบบจะสร้าง channel ใน LINE Developers ให้)
2. LINE Developers > channel ของร้าน
   - Basic settings > **Channel secret** ใส่ใน Worker เป็น `LINE_SECRET`
   - Messaging API > **Channel access token (long-lived)** กด Issue แล้วใส่เป็น `LINE_TOKEN`
   - Webhook URL = `<ลิงก์ Worker>/line` > Verify > เปิด **Use webhook**
3. OA Manager > การตอบกลับ (Response settings): เปิด **Webhook** และเปิด **แชท** ไว้ด้วย (ทีมยังตอบเองได้) ปิด **ข้อความตอบกลับอัตโนมัติ** ไม่งั้นจะตอบซ้ำสองข้อความ
4. ดู **LINE OA ID** (ขึ้นต้น @ ใต้ชื่อบัญชี) ไปใส่ที่เว็บหลัก `#admin` > ตั้งค่าร้าน > LINE OA ID > บันทึก > ส่งขึ้นเว็บ แล้ว commit `products.js`
   ถ้ายังไม่ใส่ ปุ่ม LINE จะคัดลอกข้อความให้ แล้วเปิดลิงก์เพิ่มเพื่อนเดิม ผู้ปกครองต้องวางข้อความเอง

## ขั้นที่ 4 · Facebook Messenger

1. https://developers.facebook.com > My Apps > Create app > ใช้กรณี "Engage with customers on Messenger" (ประเภท Business)
2. Messenger > Settings (หรือ Messenger API Settings)
   - เชื่อมเพจ Tiny Step Kids > Generate token ใส่ใน Worker เป็น `FB_PAGE_TOKEN`
   - Webhooks: Callback URL = `<ลิงก์ Worker>/fb`, Verify token = ข้อความที่ตั้งเอง (ใส่ใน Worker เป็น `FB_VERIFY` ก่อนกด Verify)
   - Subscribe เพจกับฟิลด์ `messages`, `messaging_postbacks`, `messaging_referrals`
3. App settings > Basic > **App secret** ใส่ใน Worker เป็น `FB_APP_SECRET`
4. ทดสอบด้วยบัญชีที่เป็นแอดมินเพจก่อน ตอนแอปยังอยู่โหมด Development คนทั่วไปที่ไม่มีบทบาทในแอปหรือเพจจะยังไม่ได้รับคำตอบ
   ถ้าเปิดแอปเป็น Live แล้วลูกค้ายังไม่ได้คำตอบ ให้ขอ Advanced Access ของ `pages_messaging` ใน App Review
5. ลิงก์ Messenger ใช้ `TSK_SHOP.order` (ค่าเริ่ม `m.me/tinystepkidsbykrulukpad`)

## ทดสอบ

- เปิด `<ลิงก์ Worker>` ในเบราว์เซอร์ ต้องเห็น "Tiny Smart bridge is running"
- ทำแบบประเมินจนถึงหน้าผล > กด LINE > ส่งข้อความ > บอทควรตอบ "ได้รับผลของน้องแล้วค่ะ" แล้วถามว่าอยากได้แบบไหน และน้องชอบอะไร จากนั้นแจ้งรหัสรายงาน
- `#admin` > รายงาน AI ต้องเห็นรายงานนั้น > ติ๊กสินค้า > ส่งเข้าแชท > ใน LINE ต้องเห็นข้อความครูพร้อมการ์ดสินค้า
- ถ้าเงียบ: Cloudflare > Worker > Logs (เปิด real-time) ดูว่า `bad signature` (secret ผิด), `gas said …` (Apps Script ยังไม่ deploy เวอร์ชันใหม่ หรือ BOT_KEY ไม่ตรง)
