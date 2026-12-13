import api from '@/config/axios'
export interface StepPlot { id: number; name: string; nameEn: string; x: number; y: number; threshold: number }
export interface StepConstruction {plotId: number; item: string; kind: string; nickname: string; createdAt: number}
export interface StepWorld {
  bound: boolean; day: string; tomorrow: string; serverTime: number; endsAt: number; members: number; plots: StepPlot[]
  steps: number; lastSync: number; myRank: number; totalSteps: number; myTodayPlot: number; myTomorrowPlot: number; latestItem: string; bookings: {plotId:number; participants:number}[]
  myBookings: {plotId:number; day:string}[]; myWins: {plotId:number}[]; myBuilds: {plotId:number;kind:string}[]
  buildings: StepConstruction[]; history: StepConstruction[]; results: {plotId:number;steps:number;nickname:string|null}[]
}
// JDBC driver label casing differs between local H2 and MySQL.
function labels<T>(data: T): T {
  if (Array.isArray(data)) return data.map(labels) as T
  if (data && typeof data === 'object') {
    const names:Record<string,string>={plotid:'plotId',createdat:'createdAt'}
    return Object.fromEntries(Object.entries(data).map(([k,v])=>[names[k.toLowerCase()]||k,labels(v)])) as T
  }
  return data
}
export async function getStepWorld(signedIn: boolean): Promise<StepWorld> { return labels(await api.get(`/${signedIn?'user':'public'}/games/step-land/world`)) }
export const claimStepWatch=(ticket:string)=>api.post('/user/games/step-land/claim',{ticket})
export const bookStepPlot=(plotId:number,day:string)=>api.post('/user/games/step-land/booking',{plotId,day})
export const buildStepPlot=(plotId:number,kind:string,item:string,requestId:string)=>api.post('/user/games/step-land/build',{plotId,kind,item,requestId})
