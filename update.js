// data.json'ni GitHub'dagi haqiqiy ma'lumotlar bilan yangilaydi: GITHUB_TOKEN=... node update.js
const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, 'data.json');
const data = JSON.parse(fs.readFileSync(FILE, 'utf8'));

const QUERY = `query($login:String!,$from:DateTime!,$to:DateTime!){
  viewer{login}
  user(login:$login){
    contributionsCollection(from:$from,to:$to){contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}
    repositories(first:100,ownerAffiliations:OWNER,isFork:false){
      totalCount nodes{name pushedAt languages(first:20){edges{size node{name}}}}
    }
  }
}`;

// Kun Toshkent vaqti (UTC+5) bo'yicha: Action serveri UTC'da ishlaydi va bugunni kech ko'radi
const today = new Date(Date.now() + 5 * 36e5).toISOString().slice(0, 10);
const to = `${today}T23:59:59Z`;
const from = new Date(Date.parse(`${today}T00:00:00Z`) - 364 * 864e5).toISOString();

async function main() {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: QUERY, variables: { login: data.login, from, to } }),
  });
  const json = await res.json();
  if (!res.ok || json.errors || !json.data.user) throw new Error(`GitHub API ${res.status}: ${JSON.stringify(json.errors || json)}`);
  const { viewer, user } = json.data;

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

  // Repolar va tillar: faqat egasining tokeni yopiq repolarni ko'radi. Action'da avvalgi qiymat qoladi
  if (viewer.login === data.login) {
    set('repos', user.repositories.totalCount);
    const named = data.languages.map((l) => l.name).filter((n) => n !== 'Other');
    const sum = Object.fromEntries(data.languages.map((l) => [l.name, 0]));
    user.repositories.nodes.forEach((r) => {
      if (r.name === data.login) return;
      r.languages.edges.forEach((e) => { sum[named.includes(e.node.name) ? e.node.name : 'Other'] += e.size; });
    });
    data.languages.forEach((l) => { l.bytes = sum[l.name]; });
    data.about.forEach((a) => {
      const repo = user.repositories.nodes.find((r) => r.name === a.repo);
      if (repo) a.date = repo.pushedAt.slice(0, 10);
    });
  }

  fs.writeFileSync(FILE, JSON.stringify(data, null, 2) + '\n');
  console.log(`OK: ${data.today}, ${cal.totalContributions} contributions, streak ${streak}`);
}

main().catch((e) => { console.error(e.message); process.exit(1); });
