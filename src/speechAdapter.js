export class SpeechAdapter{
 speak(word){
  if(!('speechSynthesis' in window)||!('SpeechSynthesisUtterance' in window))return Promise.reject(Error('当前浏览器不支持语音合成'));
  return new Promise((resolve,reject)=>{const u=new SpeechSynthesisUtterance(word);u.lang='en-US';u.rate=.85;u.onend=resolve;u.onerror=()=>reject(Error('语音暂不可用，仍可继续文字学习'));window.speechSynthesis.cancel();window.speechSynthesis.speak(u)})
 }
}
