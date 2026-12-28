import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import axios from 'axios'
import { ArrowRight, ChevronRight, CirclePlus, Droplets, FolderTree, Heart, House, ImagePlus, Layers3, Package, Paintbrush, Pencil, Search, Shield, Sparkles, Star, ToggleLeft, ToggleRight, Trees, Truck, Wrench, X, Zap } from 'lucide-react'
import { api, messageForError, type ServiceCategory } from '../../api'

type CategoryDraft=ServiceCategory|null
const slugify=(value:string)=>value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
const iconChoices=['Wrench','House','Sparkles','Droplets','Zap','Shield','Paintbrush','Trees','Truck','Package','Heart','Star']

export default function ServiceCategoryManagementPage() {
  const [categories,setCategories]=useState<ServiceCategory[]>([])
  const [query,setQuery]=useState('')
  const [status,setStatus]=useState('')
  const [loading,setLoading]=useState(true)
  const [error,setError]=useState('')
  const [loadError,setLoadError]=useState('')
  const [loadUnauthorized,setLoadUnauthorized]=useState(false)
  const [draft,setDraft]=useState<CategoryDraft|undefined>(undefined)
  const [parentForChild,setParentForChild]=useState<string|null>(null)
  const [toast,setToast]=useState('')
  const [expanded,setExpanded]=useState<Set<string>>(new Set())

  const load=useCallback(async()=>{
    setLoading(true);setLoadError('');setLoadUnauthorized(false)
    try { const {data}=await api.get<ServiceCategory[]>('/admin/service-categories');setCategories(data);setExpanded(new Set()) }
    catch(failure){setLoadError(messageForError(failure));setLoadUnauthorized(axios.isAxiosError(failure)&&failure.response?.status===401)}
    finally{setLoading(false)}
  },[])
  useEffect(()=>{void load()},[load])

  const children=useMemo(()=>{
    const result=new Map<string,ServiceCategory[]>()
    for(const item of categories)if(item.parentId)result.set(item.parentId,[...(result.get(item.parentId)??[]),item].sort(orderBy))
    return result
  },[categories])
  const matches=(item:ServiceCategory)=>{
    const text=`${item.name} ${item.slug} ${item.description??''}`.toLowerCase()
    return (!query||text.includes(query.trim().toLowerCase()))&&(!status||(status==='ACTIVE'?item.active:!item.active))
  }
  const roots=useMemo(()=>categories.filter(item=>item.parentId===null&&(matches(item)||(children.get(item.id)??[]).some(matches))).sort(orderBy),[categories,children,query,status])
  async function save(event:FormEvent<HTMLFormElement>,imageUrl:string){
    event.preventDefault();if(draft===undefined)return
    const form=new FormData(event.currentTarget)
    const body={parentId:parentForChild??draft?.parentId??null,name:String(form.get('name')||'').trim(),slug:String(form.get('slug')||'').trim().toLowerCase(),description:String(form.get('description')||'').trim()||null,imageUrl:imageUrl||null,iconKey:String(form.get('iconKey')||'').trim()||null,displayOrder:Number(form.get('displayOrder')||0)}
    try{if(draft)await api.put(`/admin/service-categories/${draft.id}`,body);else await api.post('/admin/service-categories',body);setDraft(undefined);setParentForChild(null);notify(draft?'Category updated.':'Category created inactive.');await load()}
    catch(failure){setError(messageForError(failure))}
  }
  async function changeStatus(category:ServiceCategory){const active=!category.active;const reason=window.prompt(`Reason for ${active?'activating':'deactivating'} ${category.name}:`);if(!reason?.trim())return;try{await api.patch(`/admin/service-categories/${category.id}/status`,{active,reason:reason.trim()});notify(`Category ${active?'activated':'deactivated'}.`);await load()}catch(failure){setError(messageForError(failure))}}
  function notify(message:string){setToast(message);window.setTimeout(()=>setToast(''),3200)}
  function startCreate(parentId:string|null){setParentForChild(parentId);setDraft(null)}
  function toggleExpanded(id:string){setExpanded(current=>{const next=new Set(current);next.has(id)?next.delete(id):next.add(id);return next})}

  return <main className="page-content category-admin-page">
    <div className="page-heading category-admin-heading">
      <div><span className="eyebrow">MARKETPLACE</span><h1>Service categories</h1><p>Keep the service catalogue organized.</p></div>
      <div className="category-admin-actions"><span className="total-chip"><Layers3 size={15}/>{categories.length} total</span><button className="button button-primary" onClick={()=>startCreate(null)}><CirclePlus size={15}/>Add category</button></div>
    </div>
    <section className="users-panel category-admin-panel">
      <div className="users-toolbar category-admin-toolbar">
        <label className="search-form"><Search size={16}/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search categories" aria-label="Search categories"/>{query&&<button type="button" className="category-search-clear" aria-label="Clear search" onClick={()=>setQuery('')}><X size={13}/></button>}</label>
        <select aria-label="Filter category status" value={status} onChange={event=>setStatus(event.target.value)}><option value="">All statuses</option><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option></select>
      </div>
      {error&&<div className="category-admin-error" role="alert">{error}</div>}
      <div className="category-list-heading"><span>Main categories</span><span>{roots.length} groups</span></div>
      <div className="category-admin-list">
        {loading?<div className="category-admin-loading">Loading categories…</div>:loadError?<div className="category-admin-error category-admin-load-error" role="alert"><span>{loadError}</span><div><button className="button button-quiet" onClick={()=>void load()}>Retry</button>{loadUnauthorized&&<button className="button button-primary" onClick={()=>{sessionStorage.removeItem('bb_access_token');window.location.replace('/admin/login')}}>Sign in again</button>}</div></div>:roots.length?roots.map(root=>{
          const subs=(children.get(root.id)??[]).filter(matches)
          const open=expanded.has(root.id)||Boolean(query.trim()&&subs.length)
          return <section className="category-tree-group" key={root.id}>
            <CategoryRow category={root} childCount={children.get(root.id)?.length??0} expanded={open} onToggle={()=>toggleExpanded(root.id)} onEdit={()=>{setParentForChild(null);setDraft(root)}} onStatus={()=>void changeStatus(root)} onAddChild={()=>startCreate(root.id)}/>
            {open&&subs.map(sub=><CategoryRow key={sub.id} category={sub} subcategory onEdit={()=>{setParentForChild(null);setDraft(sub)}} onStatus={()=>void changeStatus(sub)}/>)}
          </section>
        }):<div className="category-admin-empty"><span><FolderTree size={19}/></span><b>{categories.length?'No matching categories':'No categories yet'}</b><p>{categories.length?'Try a different search or status.':'Add a category to start organizing your services.'}</p>{categories.length?<button className="button button-quiet" onClick={()=>{setQuery('');setStatus('')}}>Clear filters</button>:<button className="button button-primary" onClick={()=>startCreate(null)}><CirclePlus size={14}/>Add category</button>}</div>}
      </div>
      <div className="category-admin-footer"><span>{categories.filter(item=>item.parentId===null).length} main categories · {categories.filter(item=>item.parentId!==null).length} subcategories</span><span><Shield size={14}/>Changes are recorded in <a href="/admin/audit">Audit history <ArrowRight size={12}/></a></span></div>
    </section>
    {draft!==undefined&&<CategoryEditor category={draft} parent={parentForChild?categories.find(item=>item.id===parentForChild)??null:null} onClose={()=>{setDraft(undefined);setParentForChild(null)}} onSave={save}/>}
    {toast&&<div className="toast" role="status">{toast}</div>}
  </main>
}

function CategoryRow({category,subcategory=false,childCount=0,expanded=false,onToggle,onEdit,onStatus,onAddChild}:{category:ServiceCategory;subcategory?:boolean;childCount?:number;expanded?:boolean;onToggle?:()=>void;onEdit:()=>void;onStatus:()=>void;onAddChild?:()=>void}) {
  const Icon=category.iconKey?iconFor(category.iconKey):FolderTree
  return <article className={`category-row ${subcategory?'is-subcategory':'is-parent'}`}>
    {subcategory?<span className="category-tree-connector"><span/></span>:<button type="button" className="category-tree-toggle" aria-label={`${expanded?'Collapse':'Expand'} ${category.name}`} aria-expanded={expanded} onClick={onToggle}>{childCount?<ChevronRight size={16}/>:<span className="category-tree-spacer"/>}</button>}
    <div className={`category-image-preview ${subcategory?'small':''}`}>{category.imageUrl?<img src={category.imageUrl} alt=""/>:<Icon size={subcategory?16:19}/>}</div>
    <div className="category-row-main"><div className="category-row-title"><b>{category.name}</b><span className={`status-pill ${category.active?'active':'inactive'}`}><i/>{category.active?'Active':'Inactive'}</span>{!subcategory&&<span className="category-child-count">{childCount} {childCount===1?'subcategory':'subcategories'}</span>}</div><div className="category-row-meta"><code>{category.slug}</code>{category.description&&<span className="category-description">{category.description}</span>}</div></div>
    <div className="category-row-actions">{onAddChild&&<button className="category-action-button category-add-child" title="Add a subcategory" aria-label={`Add subcategory under ${category.name}`} disabled={!category.active} onClick={onAddChild}><CirclePlus size={14}/><span>Add subcategory</span></button>}<button className="manager-icon-action" title="Edit category" aria-label={`Edit ${category.name}`} onClick={onEdit}><Pencil size={14}/></button><button className="manager-icon-action" title={category.active?'Deactivate category':'Activate category'} aria-label={`${category.active?'Deactivate':'Activate'} ${category.name}`} onClick={onStatus}>{category.active?<ToggleRight size={16}/>:<ToggleLeft size={16}/>}</button></div>
  </article>
}
function iconFor(key:string){const icons:Record<string,typeof Wrench>={Wrench,House,Sparkles,Droplets,Zap,Shield,Paintbrush,Trees,Truck,Package,Heart,Star};return icons[key]??FolderTree}

function CategoryEditor({category,parent,onClose,onSave}:{category:ServiceCategory|null;parent:ServiceCategory|null;onClose:()=>void;onSave:(event:FormEvent<HTMLFormElement>,imageUrl:string)=>void}){
 const [imageUrl,setImageUrl]=useState(category?.imageUrl??'');const [uploading,setUploading]=useState(false);const [uploadError,setUploadError]=useState('');const [slug,setSlug]=useState(category?.slug??'')
 async function upload(file?:File){if(!file)return;setUploadError('');if(file.size>5*1024*1024){setUploadError('Choose an image no larger than 5 MB.');return}setUploading(true);try{const form=new FormData();form.append('file',file);const {data}=await api.post<{imageUrl:string}>('/admin/service-categories/images',form,{headers:{'Content-Type':'multipart/form-data'}});setImageUrl(data.imageUrl)}catch(failure){setUploadError(messageForError(failure))}finally{setUploading(false)}}
 return <div className="modal-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)onClose()}}><section className="status-dialog category-editor-dialog" role="dialog" aria-modal="true" aria-labelledby="category-editor-title"><div className="dialog-top"><span className="dialog-icon"><Layers3 size={17}/></span><button className="icon-button" aria-label="Close" onClick={onClose}><X size={17}/></button></div><h2 id="category-editor-title">{category?'Edit category':parent?'Add subcategory':'Add main category'}</h2><p>{parent?`New subcategory under ${parent.name}.`:'New categories start inactive and can be activated after review.'}</p><form className="category-editor-form" onSubmit={event=>onSave(event,imageUrl)}><label className="dialog-label">Category name<input name="name" defaultValue={category?.name} maxLength={120} required onChange={event=>{if(!category)setSlug(slugify(event.target.value))}}/></label><label className="dialog-label">URL slug<input name="slug" value={slug} onChange={event=>setSlug(event.target.value.toLowerCase())} pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={140} required/></label><label className="dialog-label">Description<textarea name="description" rows={3} maxLength={1000} defaultValue={category?.description??''} placeholder="Describe the services in this category"/></label><label className="dialog-label">Category icon<select name="iconKey" defaultValue={category?.iconKey??''}><option value="">No icon selected</option>{iconChoices.map(icon=><option key={icon} value={icon}>{icon}</option>)}</select><small>Stored as an icon key so the client can render a consistent vector icon.</small></label><label className="dialog-label">Display order<input name="displayOrder" type="number" min={0} max={100000} defaultValue={category?.displayOrder??0} required/></label><div className="category-upload-block"><div className="category-upload-heading"><span><ImagePlus size={15}/></span><div><b>Category image</b><small>Upload a PNG, JPEG or WebP image up to 5 MB to Cloudinary, or paste an HTTPS image URL</small></div></div><input type="text" value={imageUrl} onChange={event=>setImageUrl(event.target.value)} placeholder="https://res.cloudinary.com/... or upload an image" aria-label="Category image URL"/>{imageUrl&&<div className="category-upload-preview"><img src={imageUrl} alt="Category preview"/><button type="button" className="category-remove-image" onClick={()=>setImageUrl('')}>Remove image</button></div>}<label className="category-file-control">{uploading?'Uploading…':'Upload image'}<input type="file" accept="image/png,image/jpeg,image/webp" disabled={uploading} onChange={event=>void upload(event.target.files?.[0])}/></label>{uploadError&&<span className="category-upload-error" role="alert">{uploadError}</span>}</div><div className="dialog-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={uploading}>{category?'Save category':'Create category'}</button></div></form></section></div>
}
function orderBy(a:ServiceCategory,b:ServiceCategory){return a.displayOrder-b.displayOrder||a.name.localeCompare(b.name)}
