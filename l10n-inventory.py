import json,re,html
from pathlib import Path
from html.parser import HTMLParser
catalog=json.loads(Path('locales.json').read_text())
langs=catalog['languages']; keys=catalog['keys']; trans=catalog['translations']; found={}
def add(s,path):
 s=html.unescape(s).strip()
 if not s or not re.search(r'[A-Za-z]',s) or re.fullmatch(r'https?://\S+|[\w.+-]+@[\w.-]+|[\d\W_]+',s): return
 missing=[l for l in langs if s not in keys or keys.index(s)>=len(trans.get(l,[])) or not trans[l][keys.index(s)].strip()]
 if missing: found.setdefault(s,{'locations':[], 'missing':missing})['locations'].append(str(path))
class Parser(HTMLParser):
 def __init__(self,path): super().__init__(convert_charrefs=True); self.path=path; self.stack=[]
 def handle_starttag(self,tag,attrs):
  if tag not in ('meta','link','input','img','br','hr','source','wbr','path','rect','circle'): self.stack.append(tag)
  for k,v in attrs:
   if k in ('aria-label','placeholder','title','alt') and v: add(v,self.path)
 def handle_endtag(self,tag):
  if tag in self.stack: self.stack=self.stack[:len(self.stack)-1-self.stack[::-1].index(tag)]
 def handle_data(self,data):
  if not any(x in self.stack for x in ('script','style','svg')): add(data,self.path)
for p in Path('.').rglob('*.html'):
 if '.git' not in p.parts:
  parser=Parser(p); parser.feed(p.read_text())
# Forecast generates visible text after page load. Extract its condition names,
# textContent assignments, and share-sheet title alongside static HTML.
p=Path('strata/forecast.html')
if p.exists():
 source=p.read_text()
 for match in re.findall(r'\b(?:textContent\s*=|title\s*:)\s*"([^"]+)"',source): add(match,p)
 conditions=re.search(r'CONDITIONS=\{(.*?)\};',source)
 if conditions:
  for match in re.findall(r'\d+:"([^"]+)"',conditions.group(1)): add(match,p)
 for match in re.findall(r'"([^"]+)"\s*:\s*"([^"]+)"',source):
  for item in match:
   if ' ' in item and len(item)>5: add(item,p)
for p in Path('.').rglob('*.md'):

 if p.name in ('README.md','AGENTS.md') or '.git' in p.parts: continue
 for line in p.read_text().splitlines():
  line=re.sub(r'^\s*(?:#+\s*|[-*]\s*)','',line); line=re.sub(r'\[([^]]+)\]\([^)]+\)',r'\1',line); line=line.replace('**','').replace('`','')
  add(line,p)
Path('l10n-inventory.json').write_text(json.dumps(found,ensure_ascii=False,indent=2)+'\n')
print(len(found),'incomplete strings')
