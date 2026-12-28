export type Kind = 'income' | 'expense' | 'debt' | 'repayment' | 'capital' | 'request';
export type Entry = {id:string; title:string; kind:Kind; amount:number; date:string; status?:'pending'|'approved'|'rejected'|'paid'; debtId?:string};
export const money = (n:number) => new Intl.NumberFormat('en-ET',{maximumFractionDigits:2}).format(n)+' ETB';
export const seed:Entry[] = [
{id:'1',title:'Website development',kind:'income',amount:75000,date:'2026-12-20'},
{id:'2',title:'SEO services',kind:'income',amount:45000,date:'2026-12-22'},
{id:'3',title:'Office rent',kind:'expense',amount:25000,date:'2026-12-23'},
{id:'4',title:'Equipment and operations',kind:'expense',amount:40000,date:'2026-12-24'},
{id:'5',title:'Founder contribution',kind:'capital',amount:30000,date:'2026-12-24'},
{id:'6',title:'Opening business debt',kind:'debt',amount:45000,date:'2026-12-24'},
{id:'7',title:'Sales transport',kind:'request',amount:5000,date:'2026-12-25',status:'pending'}];
export function totals(entries:Entry[]) { const sum=(k:Kind)=>entries.filter(e=>e.kind===k).reduce((s,e)=>s+e.amount,0); return {income:sum('income'),expense:sum('expense'),cash:sum('income')+sum('capital')-sum('expense')-sum('repayment'),debt:sum('debt')-sum('repayment')}; }
