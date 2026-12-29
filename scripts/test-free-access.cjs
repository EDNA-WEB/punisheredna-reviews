const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
const read=p=>fs.readFileSync(p,'utf8');
for(const dir of ['app','lib','components']){
 for(const p of fs.readdirSync(dir,{recursive:true}).filter(x=>/\.tsx?$/.test(x))){
   assert.doesNotMatch(read(dir+'/'+p),/Golden[ -]?Ticket|membershipUntil|isActiveMember|isMember\b|membershipCode|MAX_FREE_PAGE|onlineFreeForAll|buyMeACoffeeUrl/i,p);
 }
}
for(const file of ['app/api/admin/membership/route.ts','app/api/membership/redeem/route.ts','app/nastavenia/clenstvo/page.tsx','app/admin/clenstvo/page.tsx'])assert(!fs.existsSync(file));
const filters={};
new Function('exports',ts.transpileModule(read('lib/publishedFilter.ts'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(filters);
const now=Date.now();
const filter=filters.publishedNewsFilter();
assert.equal(filter.isDraft,false);
assert(+filter.OR[0].publishAt.lte>=now);
assert.equal(filter.OR[1].publishAt,null);
assert(+filter.OR[1].createdAt.lte>=now);
assert(+filters.movieVisibleFilter().createdAt.lte>=now);
for(const p of ['app/api/comments/[id]/route.ts','app/api/posts/[id]/route.ts']){
 const code=read(p);
 assert.match(code,/!isAdmin && !isOwner/);
 assert.match(code,/status: 401/);
}
assert.match(read('app/api/box-office/compare/route.ts'),/approved: true/);
assert.match(read('app/blog/[id]/page.tsx'),/draftBlocked = post.isDraft;/);
console.log('Free access, publication cutoffs, ownership and retired routes OK');
