import {countPlatformText} from './refts/index'
import {countLength} from './refts/count.length'
export function measure(project:string,platform:string,text:string) {
  return project==="openpost" ? countPlatformText(platform,text):countLength(platform,text)
}
