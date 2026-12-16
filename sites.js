// Where people live. These blocks of the city have no buildings: the settlement stands on the street.
export const SITES=[
 {id:'camp',name:'かまどの野営地',kind:'野営地',pop:10,i0:2,i1:2,j0:0,j1:0},
 {id:'hamlet',name:'ふたば集落',kind:'集落',pop:20,i0:-4,i1:-3,j0:3,j1:3},
 {id:'village',name:'みなと村',kind:'村',pop:35,i0:6,i1:7,j0:-9,j1:-8},
 {id:'fort',name:'くろがね拠点',kind:'拠点',pop:50,i0:-10,i1:-9,j0:-9,j1:-8},
 {id:'citadel',name:'あかつき大拠点',kind:'大拠点',pop:70,i0:5,i1:7,j0:7,j1:9}
].map(s=>{
 const x0=s.i0*24-12,x1=s.i1*24+12,z0=s.j0*26-13,z1=s.j1*26+13
 return {...s,x0,x1,z0,z1,x:(x0+x1)/2,z:(z0+z1)/2}
})
export const siteCell=(i,j)=>SITES.some(s=>i>=s.i0&&i<=s.i1&&j>=s.j0&&j<=s.j1)
export const siteAt=(x,z,pad=0)=>SITES.find(s=>x>s.x0-pad&&x<s.x1+pad&&z>s.z0-pad&&z<s.z1+pad)
