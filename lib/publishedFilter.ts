// Public as soon as the scheduled publication time is reached.
export function publishedNewsFilter(){
 const cutoff=new Date();
 return {isDraft:false,OR:[{publishAt:{lte:cutoff}},{publishAt:null,createdAt:{lte:cutoff}}]};
}

export function movieVisibleFilter(){
 return {createdAt:{lte:new Date()}};
}
