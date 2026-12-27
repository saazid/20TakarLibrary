# ২০ টাকার লাইব্রেরি
অ্যাডমিন প্যানেল: সাইটের ঠিকানার শেষে `#admin`

## ডেমো
`index.html` খুলুন। তথ্য শুধু ওই ব্রাউজারে থাকবে।

## লাইভ করা
1. supabase.com-এ ফ্রি প্রজেক্ট খুলুন।
2. SQL Editor-এ `supabase.sql` চালান।
3. Authentication > Users থেকে 20takarlibrary@gmail.com নামে পাসওয়ার্ডসহ ইউজার বানান (Auto confirm চালু)। নতুন সাইন-আপ বন্ধ রাখুন।
4. Project Settings > API থেকে URL ও anon key `config.js`-এ বসান। service_role key কখনো বসাবেন না।
5. পুরো ফোল্ডার Netlify-তে drag-and-drop করুন।

## কোড বদলালে
`src/app.ts` বদলে `npx -p typescript@5.5.4 tsc` চালান।

## খেয়াল রাখুন
মেইল ও Drive অ্যাক্সেস আপনাকে হাতে দিতে হবে, তারপর Done চাপবেন। পেমেন্ট ব্যবস্থা এতে নেই।
