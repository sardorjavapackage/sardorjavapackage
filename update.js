// data.json'ni GitHub'dagi haqiqiy ma'lumotlar bilan yangilaydi: GITHUB_TOKEN=... PROFILE_TOKEN=... node update.js
// PROFILE_TOKEN: egasining faqat o'qiydigan tokeni (Metadata: read), yopiq repolar uchun. Bo'lmasa repolar va tillar o'zgarmaydi
const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, 'data.json');
const data = JSON.parse(fs.readFileSync(FILE, 'utf8'));

const QUERY = `query($login:String!,$from:DateTime!,$to:DateTime!){
  user(login:$login){
    contributionsCollection(from:$from,to:$to){contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}
  }
}`;

// Kun Toshkent vaqti (UTC+5) bo'yicha: Action serveri UTC'da ishlaydi va bugunni kech ko'radi
const today = new Date(Date.now() + 5 * 36e5).toISOString().slice(0, 10);
const to = `${today}T23:59:59Z`;
const from = new Date(Date.parse(`${today}T00:00:00Z`) - 364 * 864e5).toISOString();

async function rest(url) {
  const res = await fetch(`https://api.github.com${url}`, { headers: { Authorization: `Bearer ${process.env.PROFILE_TOKEN}` } });
  if (!res.ok) throw new Error(`GitHub API ${res.status}`);
  return res.json();
}

async function updateRepos(set) {
  if (!process.env.PROFILE_TOKEN) throw new Error("PROFILE_TOKEN qo'shilmagan");
  const repos = [];
  for (let page = 1, list; page === 1 || list.length === 100; page++) {
    list = await rest(`/user/repos?affiliation=owner&per_page=100&page=${page}`);
    repos.push(...list.filter((r) => r.owner.login === data.login && !r.fork));
  }
  if (!repos.some((r) => r.private)) throw new Error("token yopiq repolarni ko'rmayapti");
  // Avval hammasini o'qiymiz, keyin yozamiz: xato bo'lsa yarim yangilangan holat qolmaydi
  const langs = await Promise.all(repos.filter((r) => r.name !== data.login)
    .map((r) => rest(`/repos/${data.login}/${r.name}/languages`)));

  const sum = Object.fromEntries(data.languages.map((l) => [l.name, 0]));
  langs.forEach((l) => Object.entries(l).forEach(([name, size]) => { sum[name in sum ? name : 'Other'] += size; }));
  set('repos', repos.length);
  data.languages.forEach((l) => { l.bytes = sum[l.name]; });
  data.about.forEach((a) => {
    const repo = repos.find((r) => r.name === a.repo);
    if (repo) a.date = repo.pushed_at.slice(0, 10);
  });
  console.log(`OK: ${repos.length} repo, tillar yangilandi`);
}

async function main() {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: QUERY, variables: { login: data.login, from, to } }),
  });
  const json = await res.json();
  if (!res.ok || json.errors || !json.data.user) throw new Error(`GitHub API ${res.status}: ${JSON.stringify(json.errors || json)}`);
  const { user } = json.data;

  const cal = user.contributionsCollection.contributionCalendar;
  const days = cal.weeks.flatMap((w) => w.contributionDays).filter((d) => d.date <= today);
  // Yopiq repolardagi contributionlar yashirilsa, son keskin kamayadi: noto'g'ri raqam yozmaymiz
  const old = Object.entries(data.contributions).filter(([d]) => d >= days[0].date).reduce((a, [, n]) => a + n, 0);
  if (cal.totalContributions < old * 0.8) throw new Error(`Contributionlar soni shubhali: ${cal.totalContributions} (avval ${old})`);

  data.today = days[days.length - 1].date;
  data.contributions = Object.fromEntries(days.filter((d) => d.contributionCount).map((d) => [d.date, d.contributionCount]));

  const set = (label, value) => { data.stats.find((s) => s.label === label).value = value; };
  set('contribs', cal.totalContributions);
  set('active days', Object.keys(data.contributions).length);
  // Bugun hali commit bo'lmasa, streak uzilgan hisoblanmaydi
  let i = days.length - 1, streak = 0;
  if (!days[i].contributionCount) i--;
  for (; i >= 0 && days[i].contributionCount; i--) streak++;
  set('streak', streak);

  // Token eskirgan yoki yo'q bo'lsa ham streak yangilanaveradi, faqat ogohlantirish chiqadi
  try {
    await updateRepos(set);
  } catch (e) {
    console.log(`::warning::Repolar va tillar yangilanmadi: ${e.message}`);
  }

  fs.writeFileSync(FILE, JSON.stringify(data, null, 2) + '\n');
  console.log(`OK: ${data.today}, ${cal.totalContributions} contributions, streak ${streak}`);
}

main().catch((e) => { console.error(e.message); process.exit(1); });
