// The bridge controls use integer ohms from 2 to 60. Read from the end
// closest to the first band. A missing tolerance band means ±20% by convention.
const digits=['#171619','#763619','#d22222','#f47813','#f8cb2d','#146f40','#2255c7','#813a99','#888888','#ffffff'];
export function bridgeBands(ohms){
  const v=Number(ohms);
  if(!Number.isInteger(v)||v<1||v>99)return [];
  return v<10?[digits[v],digits[0],'#bf9233']:[digits[Math.floor(v/10)],digits[v%10],digits[0]];
}
