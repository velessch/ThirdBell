export function memoryStore(){
 const rooms=new Map();
 return {
  clean(now){for(const [key,row] of rooms) if(row.expires<=now)rooms.delete(key)},
  add(key,data,now){if(rooms.has(key))return false;rooms.set(key,{data,rev:1,expires:now+28800000});return true},
  read:key=>rooms.get(key),
  commit(key,rev,data,now){
   if(rooms.get(key)?.rev!==rev)return false;
   if(data)rooms.set(key,{rev:rev+1,data,expires:now+28800000});else rooms.delete(key);
   return true
  }
 }
}
