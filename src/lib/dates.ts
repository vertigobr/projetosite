// As datas do frontmatter são horário de Brasília sem fuso e o Zod as lê como UTC (a hora de parede fica nos campos UTC).
// Devolve o instante real, respeitando o horário de verão que o Brasil teve até fev/2019 (-02:00).
const zone = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
const wall = (ms: number) => zone.format(new Date(ms)).replace(", ", "T");

export function brtInstant(d: Date): Date {
  const want = d.toISOString().slice(0, 19);
  for (const hours of [3, 2]) {
    const ms = d.getTime() + hours * 3600e3;
    if (wall(ms) === want) return new Date(ms);
  }
  return new Date(d.getTime() + 3 * 3600e3);
}
