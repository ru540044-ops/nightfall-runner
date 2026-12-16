import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const read=file=>readFileSync(file,'utf8')
let html=read('dist/index.html')
html=html.replace(/<script type="module" crossorigin src="\/(.*?)"><\/script>/,(_,path)=>
 '<script type="module">'+read('dist/'+path).replaceAll('</script','<\\/script')+'</script>')
html=html.replace(/<link rel="stylesheet" crossorigin href="\/(.*?)">/,(_,path)=>
 '<style>'+read('dist/'+path).replace(/url\(\/(.*?)\)/g,(_,file)=>
 'url(data:font/'+file.split('.').pop()+';base64,'+readFileSync('dist/'+file).toString('base64')+')')+'</style>')
for(const name of ['three','@fontsource/barlow-condensed','@fontsource/rajdhani'])
 html+='\n<!-- '+name+'\n'+read('node_modules/'+name+'/LICENSE').replaceAll('--','—')+' -->'
writeFileSync('NIGHTFALL-RUNNER.html',html)
mkdirSync('docs',{recursive:true})
writeFileSync('docs/index.html',html)
