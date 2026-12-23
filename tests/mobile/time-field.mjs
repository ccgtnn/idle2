export async function setTime(root,name,value){
 await root.getByRole('button',{name,exact:true}).click()
 const dialog=root.getByRole('dialog',{name,exact:true})
 for(const digit of value.replace(':','')){
  await dialog.getByRole('button',{name:digit,exact:true}).click()
 }
 await dialog.getByRole('button',{name:'Готово'}).click()
}
