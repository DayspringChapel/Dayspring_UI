export const VIDEO_COLLECTIONS = [
    {value:'Services',label:'Sermons'},
    {value:'Highlights',label:'Highlights'},
    {value:'Highlights/HCC',label:'HCC highlights'},
    {value:'Highlights/Weekly highlights',label:'Weekly highlights'},
    {value:'Shorts',label:'Shorts'},
];
export const VIDEO_FOLDERS=['Services/Sunday Sermon','Services/Wednesday Services','Services/Other recordings','Highlights/HCC','Highlights/Weekly highlights','Shorts'];
export function videoCollectionLabel(folder){
    if(folder==='Services')return 'Sermons';
    return folder?.replace(/^Services\//,'Sermons/').replaceAll('/',' · ')||'Video';
}
