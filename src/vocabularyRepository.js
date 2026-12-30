export class VocabularyRepository {
  constructor(words){
    if(!Array.isArray(words)||words.length<4) throw Error('词库至少需要四个单词');
    this.words=words; this.byId=new Map();
    for(const w of words){
      if(typeof w.wordId!=='string'||!w.wordId||typeof w.word!=='string'||!w.word||typeof w.meaning!=='string'||!w.meaning||this.byId.has(w.wordId))throw Error('词库字段或ID异常');
      this.byId.set(w.wordId,w);
    }
  }
  static async load(){const res=await fetch('./data/vocabulary.json');if(!res.ok)throw Error('无法读取词库');return new VocabularyRepository(await res.json())}
  get(id){return this.byId.get(id)}
}
