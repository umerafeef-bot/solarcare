const paths = ["/","/why-dust","/how-it-works","/packages","/book","/login","/register","/reviews","/safety","/who-we-serve","/innovation","/demo","/faq","/sustainability","/coming-soon","/contact","/admin","/account","/nope"];
for (const p of paths) {
  const res = await fetch('http://127.0.0.1:3123' + p, { redirect: 'manual' });
  const text = await res.text();
  console.log(res.status, p, text.length, /error|Error/.test(text.slice(0, 4000)) ? 'ERRSNIPPET' : '');
}