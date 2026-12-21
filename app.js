/* METROS Study Hub — configure only the Supabase project URL and anon/publishable key. */
const SUPABASE_URL = "https://qiwqluwtmpflmekgjiob.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_SA2ullhPQI-ftOEUfBqcvQ_oRendrnb";
// Public read-only Google Drive folder configuration. Restrict the API key by HTTP referrer and Drive API.
const GOOGLE_DRIVE_API_KEY = "AIzaSyD53iYS0MZgzcQBBXHXVXEISqytGHin0Sk";
const GOOGLE_DRIVE_FOLDER_ID = "1n6gS6uo_G2SW3Uenhg9FpXieha74HPcA";
const configured = !SUPABASE_URL.startsWith("YOUR_") && !SUPABASE_ANON_KEY.startsWith("YOUR_");
const db = configured && window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY,{global:{fetch:networkAwareFetch}}) : null;
const COURSES = ["Biochemistry","Histology","Physiology","Embryology","Gross Anatomy"];
const QUIZ_UNLOCK_GEM_COST = 10;
const FLASHCARD_DECK_GEM_COST = 5;
const DEFAULT_THEME_COLOR = "#087f8c";
const LEADERBOARD_CACHE_TTL = 20_000;
const PUBLIC_PROFILE_VISUAL_CACHE_TTL = 60_000;
const PROFILE_PHOTO_BUCKET = "profile-photos";
const PROFILE_PHOTO_MAX_INPUT_BYTES = 10 * 1024 * 1024;
const PROFILE_PHOTO_MAX_BYTES = 512 * 1024;
const PROFILE_PHOTO_MAX_DIMENSION = 512;
const PAGE_STATE_TTL = 30 * 60 * 1000;
const APP_HISTORY_STATE_KEY = "metrosStudyHubNavigation";
const OFFLINE_DB_NAME = "metros-study-hub-offline";
const DOCUMENT_BUCKET = "study-documents";
const NOTIFICATION_TTL_DAYS = 14;
const SESSION_MAX_AGE = 24 * 60 * 60 * 1000;
const WEEKDAYS = ["Monday","Tuesday","Wednesday","Thursday","Friday"];
const DAY_MILLISECONDS = 24 * 60 * 60 * 1000;
const CLASS_NOTIFICATION_TTL = DAY_MILLISECONDS;
const ADMIN_ANNOUNCEMENT_TTL = 7 * DAY_MILLISECONDS;
const RECENT_QUIZ_TTL = 2 * DAY_MILLISECONDS;
const FEATURE_OPTIONS = [
  ["classes","Class timetable"],
  ["exams","MB exam schedule and countdowns"],
  ["daily_question","Question of the Day"],
  ["group_chat","Study-group chat"],
  ["quizzes","Quiz centre"],
  ["resources","Study resources"],
  ["leaderboards","Group leaderboards"],
  ["practice_scores","Manual practice-score entry"],
  ["announcements","Group announcements"],
  ["schedule_reminders","In-app class and exam reminders"],
  ["phone_class_notifications","Phone notifications for class start/end"]
];
const STREAK_MASCOTS=[
  {id:"chick",days:0,symbol:"🐣",name:"Chick"},
  {id:"fox",days:3,symbol:"🦊",name:"Fox"},
  {id:"panda",days:7,symbol:"🐼",name:"Panda"},
  {id:"dragon",days:14,symbol:"🐉",name:"Dragon"},
  {id:"unicorn",days:30,symbol:"🦄",name:"Unicorn"},
  {id:"evolving-fire",symbol:"🔥",name:"Evolving flame"},
  {id:"cat",symbol:"🐱",name:"Cat"},
  {id:"frog",symbol:"🐸",name:"Frog"},
  {id:"turtle",symbol:"🐢",name:"Turtle"}
];
const STREAK_FIRE_STAGES=[
  {days:0,name:"Ember",hue:"0deg",glow:"#ff8a00"},
  {days:3,name:"Golden flame",hue:"24deg",glow:"#ffc247"},
  {days:7,name:"Verdant flame",hue:"85deg",glow:"#93dc63"},
  {days:14,name:"Azure flame",hue:"190deg",glow:"#66cfff"},
  {days:30,name:"Cosmic flame",hue:"285deg",glow:"#c888ff"}
];
const DEFAULT_USER_PREFERENCES={
  language:"system",timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC",region:"global",
  darkMode:false,density:"comfortable",textSize:"medium",reduceMotion:false,noAutoplay:true,
  streakMascot:"evolving",
  highContrast:false,colorVision:"none",announcementAlerts:true,scheduleAlerts:true,quizFavorites:[],savedResourceIds:[],recentItems:[],resourceNotes:{},
  homeSections:{profile:true,tasks:true,focus:true,recent:true,leaderboard:true,courses:true,quickstart:true},focusDurationMinutes:25,weeklyQuizGoal:3,
  quietHours:false,quietStart:"22:00",quietEnd:"07:00",dailyPopupLimit:6,activityConsent:true,profileBannerPhoto:true
};
const DEFAULT_ONBOARDING_PROGRESS={quizzes:false,task:false,studyTools:false,resources:false,progress:false,enabled:false,dismissed:true};
const $ = id => document.getElementById(id);
const esc = v => String(v ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let suppressAppHistory=false,activeHistoryOverlay="",appOverlayClosing=false,offlineDbPromise=null,offlineSyncInProgress=false,offlineConnectionState=navigator.onLine?"online":"offline";
document.addEventListener("contextmenu",event=>event.preventDefault());
$("app-refresh").addEventListener("click",()=>window.location.reload());
let touchStartY=0;
document.addEventListener("touchstart",event=>{
  touchStartY=event.touches[0]?.clientY||0;
},{passive:true});
document.addEventListener("touchmove",event=>{
  const touch=event.touches[0];
  if(!touch)return;
  const deltaY=touch.clientY-touchStartY;
  if(Math.abs(deltaY)<2)return;
  let element=event.target instanceof Element?event.target:null;
  while(element&&element!==document.body){
    const overflowY=getComputedStyle(element).overflowY;
    if((overflowY==="auto"||overflowY==="scroll")&&element.scrollHeight>element.clientHeight){
      if((deltaY>0&&element.scrollTop<=0)||
        (deltaY<0&&element.scrollTop+element.clientHeight>=element.scrollHeight-1)){
        event.preventDefault();
      }
      return;
    }
    element=element.parentElement;
  }
  const scrollingElement=document.scrollingElement;
  if(!scrollingElement)return;
  const atTop=scrollingElement.scrollTop<=0;
  const atBottom=scrollingElement.scrollTop+window.innerHeight>=scrollingElement.scrollHeight-1;
  if((deltaY>0&&atTop)||(deltaY<0&&atBottom))event.preventDefault();
},{passive:false});
function activeAppPage(){
  const page=document.querySelector(".page:not(.hidden)");
  return page?.id.replace(/^page-/,"")||"home";
}
function appNavigationState(){return history.state?.[APP_HISTORY_STATE_KEY]||null}
function replaceAppHistoryState(state){
  history.replaceState({...history.state,[APP_HISTORY_STATE_KEY]:state},"",location.href);
}
function clearAppHistoryState(){
  const state={...history.state};delete state[APP_HISTORY_STATE_KEY];
  history.replaceState(state,"",location.href);
}
function recordAppPageHistory(page){
  if(suppressAppHistory)return;
  let state=appNavigationState();
  if(!state){
    replaceAppHistoryState({kind:"page",page:"home"});
    state=appNavigationState();
    if(page==="home")return;
  }
  if(state.kind==="page"&&state.page===page)return;
  history.pushState({...history.state,[APP_HISTORY_STATE_KEY]:{kind:"page",page}},"",location.href);
}
function prepareAppHistoryForPageChange(page){
  const state=appNavigationState();
  if(state?.kind==="overlay"){
    replaceAppHistoryState({kind:"page",page});
    activeHistoryOverlay="";
  }
}
function pushAppOverlayHistory(overlay){
  if(suppressAppHistory)return;
  let state=appNavigationState();
  if(!state){
    const page=activeAppPage();
    replaceAppHistoryState({kind:"page",page});
    state=appNavigationState();
  }
  const overlayState={kind:"overlay",overlay,page:state.page||activeAppPage()};
  if(state.kind==="overlay")replaceAppHistoryState(overlayState);
  else history.pushState({...history.state,[APP_HISTORY_STATE_KEY]:overlayState},"",location.href);
  activeHistoryOverlay=overlay;
}
function closeAppOverlayHistory(overlay){
  const state=appNavigationState();
  if(state?.kind==="overlay"&&state.overlay===overlay&&!suppressAppHistory){
    activeHistoryOverlay="";
    appOverlayClosing=true;
    history.back();
  }
}
window.addEventListener("popstate",event=>{
  const state=event.state?.[APP_HISTORY_STATE_KEY];
  if(state?.kind==="page"){
    suppressAppHistory=true;
    const overlay=activeHistoryOverlay;activeHistoryOverlay="";
    if(overlay)appOverlayClosing=true;
    if(overlay==="navigation")closeNavigation(false);
    else if(overlay==="settings")closeSettings(false,false);
    else if(overlay==="notifications")closeNotificationPanel(false);
    else if(overlay==="focus")closeFocusMode();
    else if(overlay==="daily-question")closeDailyQuestionPopup();
    else if(overlay==="streak")closeStreakCelebration();
    else if(overlay==="public-profile")closePublicProfile();
    else if(overlay==="seasonal-theme")closeSeasonalThemeCelebration();
    else if(overlay==="group-chat")closeGroupChat(false);
    if(state.page!==activeAppPage())showPage(state.page,true);
    suppressAppHistory=false;
    if(appOverlayClosing){appOverlayClosing=false;maybeOpenNextAutomaticPopup()}
  }else if(state?.kind==="overlay"){
    suppressAppHistory=true;
    activeHistoryOverlay=state.overlay;
    if(state.overlay==="navigation")openNavigation();
    if(state.overlay==="settings")openSettings();
    suppressAppHistory=false;
  }
});
const loadingMessage = text => `<p class="muted loading-inline skeleton-loading" role="status" aria-live="polite"><span class="sr-only">${esc(text)}</span><span class="skeleton-line"></span><span class="skeleton-line skeleton-line-short"></span></p>`;
let appLoadingHideTimer=null;
function setAppLoading(active){
  const screen=$("app-loading-screen");
  if(!screen)return;
  const appView=$("app-view");
  if(appLoadingHideTimer){clearTimeout(appLoadingHideTimer);appLoadingHideTimer=null}
  if(active){
    screen.hidden=false;screen.classList.remove("hidden","is-hiding");
    appView?.classList.remove("app-view-reveal");
    return;
  }
  if(screen.hidden)return;
  if(appView&&!appView.classList.contains("hidden")){
    appView.classList.remove("app-view-reveal");
    appView.classList.add("app-view-reveal");
  }
  screen.classList.add("is-hiding");
  appLoadingHideTimer=setTimeout(()=>{
    screen.hidden=true;screen.classList.add("hidden");screen.classList.remove("is-hiding");
    appView?.classList.remove("app-view-reveal");
    appLoadingHideTimer=null;
  },700);
}
const LEVEL_TITLE_MILESTONES=[
  {level:1,title:"Novice Scholar"},
  {level:10,title:"Committed Scholar"},
  {level:25,title:"Clinical Scholar"},
  {level:50,title:"Expert Scholar"},
  {level:75,title:"Master Scholar"},
  {level:100,title:"Legendary Scholar"},
  {level:125,title:"Luminary Scholar"},
  {level:150,title:"Grandmaster Scholar"},
  {level:175,title:"Paragon Scholar"},
  {level:200,title:"Scholar Laureate"},
  {level:250,title:"Sage Scholar"},
  {level:300,title:"Eminent Scholar"},
  {level:400,title:"Pillar of METROS"},
  {level:500,title:"Legacy Scholar"}
];
function xpRequiredForLevel(level){
  const target=Math.max(1,Math.floor(Number(level)||1));
  return 10*(target-1)*(target+6);
}
function levelForXp(xp){
  const total=Math.max(0,Math.floor(Number(xp)||0));
  return Math.max(1,Math.floor((Math.sqrt(49+0.4*total)-7)/2)+1);
}
function levelTitleFor(level){
  const target=Math.max(1,Math.floor(Number(level)||1));
  let title=LEVEL_TITLE_MILESTONES[0].title;
  for(const milestone of LEVEL_TITLE_MILESTONES){
    if(milestone.level>target)break;
    title=milestone.title;
  }
  return title;
}
let currentUser=null,isAdmin=false,currentProfileRole="member",currentProfileGems=0,currentProfileLevel=1,currentProfileGemsEnabled=true,currentProfileGemSettings={unlocked_items:[],equipped_items:{}},selectedPresetAvatar="",unlockedQuizIds=new Set(),activityResetSyncAvailable=false,profileAcademicFieldsAvailable=true,publicStreakSettingAvailable=true,authMode="login",quizzes=[],resources=[],adminQuizzes=[],adminResources=[],adminDailyQuestions=[],adminDailyQuestionBank=[],attempts=[],notifications=[],calendarNotifications=[],classSessions=[],mbExams=[],groupChatMessages=[],groupChatPresence=[],featureSettings=Object.fromEntries(FEATURE_OPTIONS.map(([key])=>[key,true])),userPreferences={...DEFAULT_USER_PREFERENCES},studyStreak={current:0,longest:0,lastActiveDate:null,freezeUsed:false,syncStatus:""},studyTasks=[],studyTasksAvailable=true,dailyQuestion=null,dailyQuestionCacheKey="",dailyQuestionLoadingKey="",dailyQuestionRequestId=0,adminQuestionTopicLoadId=0,streakCheckPending=false,queuedLiveNotices=[],scheduleDataLoaded=false,scheduleLoadError=null,notificationReadIds=new Set(),notificationRefreshTimer=null,chatRefreshTimer=null,chatHeartbeatTimer=null,chatTypingTimer=null,chatRecorder=null,chatRecordingStream=null,chatRecordingChunks=[],chatRecordingBlob=null,chatRecordingUrl=null,chatRecordingTimer=null,chatRecordingStartedAt=0,chatRecordingCancelled=false,chatAudioUrlCache=new Map(),activeBoard="overall",chart=null,resourceRenderId=0,recentRenderId=0,focusTimerInterval=null,focusEndsAt=0,focusRemainingSeconds=0,focusTimerPhase="focus",focusSessionStarted=false,activeTimetableDay=0,liveNoticeTimer=null,usageTimer=null,usageLastTick=null,activityPendingSeconds=0,activityLoggingUnavailable=false,adminUserRows=[],adminUserPage=1,adminUsersHaveMore=false,toastTimer=null,sessionExpiryTimer=null,sessionExpiryInProgress=false,fallbackSessionStartedAt=null,fallbackSessionUserId=null,profilePhotoFallback=null,shopCategory="themes",shopRarity="All";
let currentProfileXp=0,currentProfileVisuals={avatar_url:null,equipped_items:{}},publicProfileVisuals=new Map(),profilePhotoUrlCache=new Map(),shopPreviewTimer=null,activeShopPreview=null,shopThemeStyle="all",activeResourceTab="note",seasonalThemeSetting=null,seasonalThemeRefreshTimer=null,seasonalThemeSettingReady=false,seasonalCelebrationPending=false,seasonalReturnFocus=null,themeTransitionTimer=null;
let seasonalCalendarSetting=null,birthdayPreference=null,birthdaySettingAvailable=true,seasonalCalendarFormDirty=false,seasonalPopupOpeningKey="",seasonalCelebrationShownKey="",seasonalCelebrationClaimedKey="";
let recentItemsExpiryTimer=null,lastStreakCelebrationKey=null;
let onboardingProgress={...DEFAULT_ONBOARDING_PROGRESS};
let achievementRenderInProgress=false,achievementLoadingStartedAt=null;
let quizCompletionRefreshTimer=null;
const WEB_PUSH_PUBLIC_KEY="";
let webPushPublicKey=WEB_PUSH_PUBLIC_KEY;
const SEASONAL_THEME_SETTING_KEY="seasonal_theme_override";
const SEASONAL_CALENDAR_SETTING_KEY="seasonal_theme_calendar";
const BUILTIN_SEASONAL_EVENTS=[
  {id:"new-years-day",name:"New Year’s Day",month:1,day:1,theme_id:"new-year-fireworks"},
  {id:"valentines",name:"Valentine’s Day",month:2,day:14,theme_id:"spring-sakura-festival"},
  {id:"easter",name:"Easter",date:"easter",theme_id:"spring-sakura-festival"},
  {id:"christmas",name:"Christmas",month:12,day:25,theme_id:"winter-wonder-ward"},
  {id:"nigeria-independence",name:"Nigeria Independence Day",month:10,day:1,theme_id:"emerald-pharmacy"}
];
const THEME_STYLE_PROPERTIES=["--font-display","--font-body","--radius-card","--border-style","--shadow-glow","--bg-pattern","--motion-ease","--motion-duration"];
let userBoosterStatus={},boosterStatusLoaded=false,boosterStatusUserId=null,boosterRefreshTimer=null,hintableQuizzes=[],revealedQuizHint=null,pendingBoosterActions=new Set();
let dailyAchievementTimer=null;
let dailyQuestionFeatureAvailable=false,dailyQuestionPopupPending=false,dailyQuestionPopupClaimKey="",dailyQuestionPopupClaimedKey="",dailyQuestionPopupManualKey="";
let streakCelebrationPending=false,streakCelebrationPendingReset=false;
let quizPreviewMetadataUnavailable=false;
let activeFocusSessionId=null,focusTimerStarting=false,focusSessionRequestGeneration=0;
let leaderboardRefreshTimer=null,leaderboardFallbackTimer=null,leaderboardRenderGeneration=0,leaderboardHtmlCache=new Map();
let activeQuizCategory="uncompleted";
const CHAT_AUDIO_BUCKET="group-chat-audio";
const CHAT_MAX_VOICE_SECONDS=60;
const CHAT_MAX_VOICE_BYTES=5*1024*1024;
const CHAT_HISTORY_LIMIT=300;
const resourceLinkCache=new Map();
let driveFiles=[],driveFilesLoaded=false,driveRequestId=0;
const pendingPhoneAlerts=new Set();
function userPreferencesKey(){return currentUser?"medstudy:preferences:"+currentUser.id:null}
function studyStreakCacheKey(){return currentUser?"medstudy:study-streak:"+currentUser.id:null}
function studyTasksKey(){return currentUser?"medstudy:study-tasks:"+currentUser.id:null}
function activityResetMarkerKey(){return currentUser?"medstudy:activity-reset-at:"+currentUser.id:null}
function openOfflineDatabase(){
  if(!("indexedDB" in window))return Promise.reject(new Error("Offline storage is not available in this browser."));
  if(!offlineDbPromise)offlineDbPromise=new Promise((resolve,reject)=>{
    const request=indexedDB.open(OFFLINE_DB_NAME,1);
    request.onupgradeneeded=()=>{
      const database=request.result;
      if(!database.objectStoreNames.contains("snapshots"))database.createObjectStore("snapshots",{keyPath:"key"});
      if(!database.objectStoreNames.contains("queue"))database.createObjectStore("queue",{keyPath:"id"});
    };
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error||new Error("Could not open offline storage."));
  });
  return offlineDbPromise;
}
async function readOfflineRecord(storeName,key){
  const database=await openOfflineDatabase();
  return new Promise((resolve,reject)=>{
    const transaction=database.transaction(storeName,"readonly"),request=transaction.objectStore(storeName).get(key);
    request.onsuccess=()=>resolve(request.result||null);
    request.onerror=()=>reject(request.error||new Error("Could not read offline storage."));
    transaction.onabort=()=>reject(transaction.error||new Error("Offline storage read was interrupted."));
  });
}
async function writeOfflineRecord(storeName,record){
  const database=await openOfflineDatabase();
  return new Promise((resolve,reject)=>{
    const transaction=database.transaction(storeName,"readwrite");
    transaction.objectStore(storeName).put(record);
    transaction.oncomplete=()=>resolve();
    transaction.onerror=()=>reject(transaction.error||new Error("Could not save offline data."));
    transaction.onabort=()=>reject(transaction.error||new Error("Offline data could not be saved."));
  });
}
async function deleteOfflineRecord(storeName,key){
  const database=await openOfflineDatabase();
  return new Promise((resolve,reject)=>{
    const transaction=database.transaction(storeName,"readwrite");
    transaction.objectStore(storeName).delete(key);
    transaction.oncomplete=()=>resolve();
    transaction.onerror=()=>reject(transaction.error||new Error("Could not remove offline data."));
    transaction.onabort=()=>reject(transaction.error||new Error("Offline data could not be removed."));
  });
}
async function readAllOfflineRecords(storeName){
  const database=await openOfflineDatabase();
  return new Promise((resolve,reject)=>{
    const transaction=database.transaction(storeName,"readonly"),request=transaction.objectStore(storeName).getAll();
    request.onsuccess=()=>resolve(request.result||[]);
    request.onerror=()=>reject(request.error||new Error("Could not read the offline queue."));
    transaction.onabort=()=>reject(transaction.error||new Error("Offline queue read was interrupted."));
  });
}
function offlineSnapshotKey(name,userId=currentUser?.id){return userId?`${userId}:${name}`:null}
async function saveOfflineSnapshot(name,value,userId=currentUser?.id){
  const key=offlineSnapshotKey(name,userId);
  if(!key)return;
  await writeOfflineRecord("snapshots",{key,userId,name,value,updatedAt:Date.now()});
}
async function loadOfflineSnapshot(name,userId=currentUser?.id){
  const key=offlineSnapshotKey(name,userId);
  if(!key)return null;
  const record=await readOfflineRecord("snapshots",key);
  return record&&record.userId===userId?record:null;
}
async function queueOfflineAction(action){
  if(!currentUser)throw new Error("Sign in before saving an offline action.");
  const id=action.id||`${currentUser.id}:${Date.now()}:${Math.random().toString(36).slice(2)}`;
  await writeOfflineRecord("queue",{...action,id,userId:currentUser.id,createdAt:Date.now()});
  return id;
}
function createOfflineEventId(){
  if(crypto.randomUUID)return crypto.randomUUID();
  const bytes=new Uint8Array(16);
  if(crypto.getRandomValues)crypto.getRandomValues(bytes);
  else for(let index=0;index<bytes.length;index++)bytes[index]=Math.floor(Math.random()*256);
  bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
  const hex=[...bytes].map(value=>value.toString(16).padStart(2,"0")).join("");
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
}
async function queueOfflineActivity(eventType,page=null,activeSeconds=0){
  if(!currentUser||!userPreferences.activityConsent||!["page_view","active_time"].includes(eventType))return;
  const allowedPages=["home","classes","quizzes","progress","resources","study-tools","profile","admin"];
  const clientEventId=createOfflineEventId();
  await queueOfflineAction({
    id:`${currentUser.id}:activity:${clientEventId}`,
    type:"activity",clientEventId,eventType,
    page:allowedPages.includes(page)?page:null,
    activeSeconds
  });
}
async function queueOfflineActiveTime(seconds,page){
  let remaining=Math.max(0,Math.floor(seconds));
  while(remaining>0){
    const chunk=Math.min(60,remaining);remaining-=chunk;
    await queueOfflineActivity("active_time",page,chunk);
  }
}
async function storeOfflineActivity(eventType,page,activeSeconds=0){
  try{
    if(eventType==="active_time")await queueOfflineActiveTime(activeSeconds,page);
    else await queueOfflineActivity(eventType,page);
  }catch(error){
    console.error("Could not save an offline activity event.",error);
    setOfflineStatus("Offline activity could not be saved on this device.");
  }
}
async function syncOfflineQueue(){
  if(!currentUser||!db||isOfflineMode()||offlineSyncInProgress)return;
  offlineSyncInProgress=true;
  let pending=[];
  try{
    pending=(await readAllOfflineRecords("queue"))
      .filter(record=>record.userId===currentUser.id)
      .sort((a,b)=>a.createdAt-b.createdAt);
    if(!pending.length)return;
    setOfflineStatus(`Syncing ${pending.length} saved change${pending.length===1?"":"s"}…`);
    for(const record of pending){
      if(isOfflineMode())break;
      if(record.type==="activity"){
        if(!userPreferences.activityConsent){
          await deleteOfflineRecord("queue",record.id);continue;
        }
        const {error}=await db.rpc("sync_offline_activity",{
          p_client_event_id:record.clientEventId,p_event_type:record.eventType,
          p_page:record.page,p_active_seconds:record.activeSeconds||0
        });
        if(error)throw error;
      }else if(record.type==="profile-photo"){
        const path=`${currentUser.id}/avatar.webp`;
        const {error:uploadError}=await db.storage.from(PROFILE_PHOTO_BUCKET).upload(path,record.blob,{
          contentType:"image/webp",upsert:true,cacheControl:"0"
        });
        if(uploadError)throw uploadError;
        const {error:profileError}=await db.from("profiles").update({
          avatar_url:path,equipped_items:record.equippedItems||{}
        }).eq("id",currentUser.id);
        if(profileError)throw profileError;
        const signedPhoto=await signedProfilePhotoUrl(currentUser.id,path);
        currentProfileGemSettings.equipped_items=record.equippedItems||{};
        currentProfileVisuals={avatar_url:signedPhoto,equipped_items:record.equippedItems||{}};
        selectedPresetAvatar="";renderPresetAvatars();setProfilePhoto(signedPhoto);
        try{localStorage.removeItem(profilePhotoKey(currentUser.id))}
        catch(error){console.warn("Could not clear the local profile-photo preview.",error)}
      }
      await deleteOfflineRecord("queue",record.id);
    }
    const remaining=(await readAllOfflineRecords("queue")).filter(record=>record.userId===currentUser.id);
    if(remaining.length)setOfflineStatus(`${remaining.length} saved change${remaining.length===1?"":"s"} waiting to sync.`);
    else setOfflineStatus("");
  }catch(error){
    console.error("Could not sync saved offline changes.",error);
    setOfflineStatus("Some saved changes could not sync. They will retry when you reconnect.");
  }finally{offlineSyncInProgress=false}
}
function isOfflineMode(){return offlineConnectionState!=="online"||!navigator.onLine}
function setOfflineStatus(text){
  const status=$("offline-status");
  if(!status)return;
  status.textContent=text;status.hidden=!text;status.classList.toggle("hidden",!text);
}
function showOfflineSnapshotAge(record){
  if(!isOfflineMode()||!record?.updatedAt)return;
  const savedAt=new Intl.DateTimeFormat(undefined,{dateStyle:"medium",timeStyle:"short"}).format(new Date(record.updatedAt));
  setOfflineStatus(`Offline · saved content last synced ${savedAt}`);
}
function applyOfflineRestrictions(){
  const offline=isOfflineMode();
  document.documentElement.classList.toggle("is-offline",offline);
  if(offline){
    $("drive-preview-frame").src="";
    $("drive-viewer").classList.add("hidden");
  }
  const shopTab=document.querySelector('[data-profile-tab="shop"]');
  if(offline&&shopTab?.classList.contains("active")){
    const defaultTab=document.querySelector('[data-profile-tab]:not([data-profile-tab="shop"])');
    if(defaultTab)defaultTab.click();
  }
}
function setOfflineConnectionState(state){
  offlineConnectionState=state;
  applyOfflineRestrictions();
  if(state==="offline")setOfflineStatus("Offline — showing saved content");
  else setOfflineStatus("");
}
async function verifyOnlineConnection(){
  if(!navigator.onLine||!configured)return false;
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),5000);
  try{
    const response=await window.fetch(`${SUPABASE_URL}/auth/v1/health`,{
      headers:{apikey:SUPABASE_ANON_KEY},cache:"no-store",signal:controller.signal
    });
    return response.ok;
  }catch(_error){return false}
  finally{clearTimeout(timeout)}
}
async function handleNetworkRestored(){
  setOfflineStatus("Reconnecting…");
  for(let attempt=0;attempt<3;attempt++){
    if(await verifyOnlineConnection()){
      setOfflineConnectionState("online");
      await syncOfflineQueue();
      if(currentUser){
        const reloads=[loadContent(),loadAttempts()];
        if(currentProfileRole!=="guest"&&activeAppPage()==="study-tools")reloads.push(loadStudySchedules(),loadFlashcardDecks());
        await Promise.allSettled(reloads);
        if(activeAppPage()==="resources"){
          await renderResources();
          if(activeResourceTab==="textbook")void loadDriveFiles(true);
        }
      }
      return;
    }
    if(attempt<2)await new Promise(resolve=>setTimeout(resolve,1500));
  }
  setOfflineStatus("Waiting for the study hub connection…");
}
function loadStudyTasks(){
  studyTasks=[];studyTasksAvailable=true;
  const key=studyTasksKey();
  if(!key){renderStudyTasks();return}
  try{
    const saved=JSON.parse(localStorage.getItem(key)||"[]");
    if(!Array.isArray(saved)||saved.length>50)throw new Error("Saved task data has an unexpected format.");
    studyTasks=saved.map(task=>{
      if(!task||typeof task.id!=="string"||typeof task.title!=="string"||typeof task.completed!=="boolean"||
        (task.planId!==undefined&&typeof task.planId!=="string")||
        (task.dueDate!==null&&task.dueDate!==""&&!/^\d{4}-\d{2}-\d{2}$/.test(task.dueDate))){
        throw new Error("A saved study task is invalid.");
      }
      return {id:task.id,title:task.title,dueDate:task.dueDate||"",completed:task.completed,...(task.planId?{planId:task.planId}:{})};
    });
  }catch(error){
    studyTasksAvailable=false;
    console.error("Could not load saved study tasks.",error);
    message("study-task-status","Saved study tasks could not be read. Clear this browser's site data only if you no longer need them.",true);
  }
  renderStudyTasks();
  if(studyTasks.length)completeOnboardingStep("task");
}
function saveStudyTasks(nextTasks){
  const key=studyTasksKey();
  if(!key||!studyTasksAvailable)return false;
  try{localStorage.setItem(key,JSON.stringify(nextTasks))}
  catch(error){
    console.error("Could not save study tasks.",error);
    message("study-task-status","Could not save your task. Check available browser storage and try again.",true);
    return false;
  }
  studyTasks=nextTasks;renderStudyTasks();return true;
}
function renderStudyTasks(){
  const list=$("study-task-list");
  if(!list)return;
  const form=$("study-task-form"),clearButton=$("study-task-clear-completed");
  form.querySelectorAll("input,button").forEach(control=>control.disabled=!studyTasksAvailable);
  clearButton.classList.toggle("hidden",!studyTasksAvailable||!studyTasks.some(task=>task.completed));
  const completeCount=studyTasks.filter(task=>task.completed).length;
  const remainingCount=studyTasks.length-completeCount;
  $("study-task-summary").textContent=studyTasks.length
    ?`${remainingCount} remaining · ${completeCount} completed`
    :"Plan a few focused tasks for your next study session.";
  if(studyTasksAvailable)$("study-task-status").textContent=studyTasks.length?"Your tasks are saved on this device for your account.":"";
  const today=localDateKey();
  const ordered=[...studyTasks].sort((a,b)=>{
    if(a.completed!==b.completed)return a.completed?1:-1;
    const aDue=a.dueDate||"9999-12-31",bDue=b.dueDate||"9999-12-31";
    return aDue.localeCompare(bDue);
  });
  list.innerHTML=ordered.length?ordered.map(task=>{
    const overdue=!task.completed&&task.dueDate&&task.dueDate<today;
    const dueText=task.dueDate?`Due ${formatDate(new Date(`${task.dueDate}T12:00:00`))}`:"No due date";
    return `<li class="study-task-item${task.completed?" is-complete":""}">
      <label class="study-task-toggle"><input type="checkbox" data-study-task-toggle="${esc(task.id)}" ${task.completed?"checked":""} aria-label="${task.completed?"Mark incomplete":"Complete"}: ${esc(task.title)}"><span class="study-task-copy"><strong>${esc(task.title)}</strong><small class="${overdue?"study-task-overdue":""}">${esc(overdue?"Overdue · "+dueText:dueText)}</small></span></label>
      <button class="study-task-remove" type="button" data-study-task-remove="${esc(task.id)}" aria-label="Remove task: ${esc(task.title)}">Remove</button>
    </li>`;
  }).join(""):'<li class="study-task-empty muted">No study tasks yet. Add one small next step to get started.</li>';
  renderExamStudyPlan();
}
function utcDateKey(date=new Date()){return date.toISOString().slice(0,10)}
function renderDailyQuestion(){
  const content=$("daily-question-content"),dateLabel=$("daily-question-date");
  const sectionDate=$("daily-question-section-date"),sectionStatus=$("daily-question-section-status");
  const openButton=$("daily-question-open");
  if(!content||!dateLabel||!sectionDate||!sectionStatus||!openButton)return;
  const enabled=dailyQuestionFeatureAvailable&&featureEnabled("daily_question");
  if(!enabled){
    const paused=dailyQuestionFeatureAvailable
      ?"Question of the Day is paused by an administrator."
      :"Question of the Day is unavailable until its admin setting is configured.";
    openButton.disabled=true;openButton.textContent="Question of the Day paused";
    sectionStatus.textContent=paused;dateLabel.textContent=paused;
    content.innerHTML=`<p class="muted">${esc(paused)}</p>`;return;
  }
  if(!currentUser){
    openButton.disabled=true;openButton.textContent="Sign in to continue";
    sectionStatus.textContent="Sign in to see today’s question.";
    content.innerHTML='<p class="muted">Sign in to see today’s question.</p>';return;
  }
  if(!dailyQuestion){
    const date=`${formatDate(`${utcDateKey()}T12:00:00Z`,{dateStyle:"full",timeZone:"UTC"})} · UTC`;
    openButton.disabled=true;openButton.textContent="No question scheduled";
    sectionDate.textContent=date;sectionStatus.textContent="No question has been scheduled for today. Check back later.";
    dateLabel.textContent=date;
    content.innerHTML='<p class="muted">No question has been scheduled for today. Check back later.</p>';return;
  }
  const question=dailyQuestion,date=question.question_date;
  const formattedDate=`${formatDate(`${date}T12:00:00Z`,{dateStyle:"full",timeZone:"UTC"})} · UTC`;
  openButton.disabled=false;openButton.textContent=question.answered?"Review today's answer":"Open today's question";
  sectionDate.textContent=formattedDate;
  sectionStatus.textContent=question.answered?"You’ve answered today’s question.":"Today’s challenge is ready.";
  dateLabel.textContent=formattedDate;
  const optionKeys=["A","B","C","D"],options=question.options||{};
  const optionList=optionKeys.map(key=>{
    const correct=question.answered&&question.correct_option===key,selected=question.answered&&question.selected_option===key;
    const classes=["daily-question-option",correct?"is-correct":"",selected&&!correct?"is-selected-incorrect":""].filter(Boolean).join(" ");
    const label=question.answered
      ?`<span class="${classes}"><strong>${key}.</strong> ${esc(options[key]||"")}${correct?'<span class="daily-question-answer-label">Correct answer</span>':selected?'<span class="daily-question-answer-label">Your answer</span>':""}</span>`
      :`<label class="${classes}"><input type="radio" name="daily-question-choice" value="${key}" required><span><strong>${key}.</strong> ${esc(options[key]||"")}</span></label>`;
    return label;
  }).join("");
  const feedback=question.answered
    ?`<div class="daily-question-feedback ${question.is_correct?"is-correct":"is-incorrect"}"><strong>${question.is_correct?"Correct!":"Not quite."}</strong>${question.explanation?`<p>${esc(question.explanation)}</p>`:""}</div>`
    :"";
  const topic=question.topic&&question.topic!==question.course?` <span class="tag">${esc(question.topic)}</span>`:"";
  content.innerHTML=`<span class="tag">${esc(question.course)}</span>${topic}<h3>${esc(question.question)}</h3>${question.answered
    ?`<div class="daily-question-options-list">${optionList}</div>${feedback}`
    :`<form id="daily-question-answer-form"><fieldset><legend>Choose one answer</legend><div class="daily-question-options-list">${optionList}</div></fieldset><button class="button button-primary" type="submit">Submit answer</button></form>`}`;
}
function animateTabPanel(panel){
  if(!panel)return;
  panel.classList.remove("tab-panel-entering");
  void panel.offsetWidth;
  panel.classList.add("tab-panel-entering");
  panel.addEventListener("animationend",()=>panel.classList.remove("tab-panel-entering"),{once:true});
}
function dailyQuestionPopupKey(){return currentUser?`medstudy:daily-question-popup:${currentUser.id}:${utcDateKey()}`:""}
function hasOpenPopup(){
  return !!document.querySelector(".streak-modal.is-open,#public-profile-modal.is-open,#focus-modal.is-open,#seasonal-theme-modal.is-open,#settings-drawer[aria-hidden='false']");
}
function maybeOpenNextAutomaticPopup(){
  if(!currentUser||appOverlayClosing||!seasonalThemeSettingReady||streakCheckPending||hasOpenPopup())return;
  if(seasonalPopupOpeningKey)return;
  const celebration=activeSeasonalCelebration();
  if(seasonalCelebrationPending&&celebration){void openSeasonalThemeCelebration(celebration);return}
  if(streakCelebrationPending){
    const wasReset=streakCelebrationPendingReset;
    streakCelebrationPending=false;streakCelebrationPendingReset=false;
    if(showStreakCelebration(true,wasReset))return;
  }
  if(dailyQuestionPopupPending)void openDailyQuestionPopup(true);
}
async function openDailyQuestionPopup(automatic=false){
  if(!currentUser||!dailyQuestion||!dailyQuestionFeatureAvailable||!featureEnabled("daily_question"))return;
  const modal=$("daily-question-modal");if(!modal)return;
  if(modal.classList.contains("is-open"))return;
  const userId=currentUser.id,date=dailyQuestion.question_date,key=`${userId}:${date}`;
  if(!automatic)dailyQuestionPopupManualKey=key;
  if(!seasonalThemeSettingReady||streakCheckPending||hasOpenPopup()||seasonalPopupOpeningKey){
    dailyQuestionPopupPending=true;maybeOpenNextAutomaticPopup();return;
  }
  if(seasonalCelebrationPending&&activeSeasonalCelebration()){
    dailyQuestionPopupPending=true;maybeOpenNextAutomaticPopup();return;
  }
  const manualRequest=dailyQuestionPopupManualKey===key;
  let shouldShow=dailyQuestionPopupClaimedKey===key;
  if(!shouldShow&&dailyQuestionPopupClaimKey===key)return;
  if(!shouldShow){
    dailyQuestionPopupClaimKey=key;
    try{
      const {data,error}=await db.rpc("claim_daily_question_popup",{p_question_date:date});
      if(error)throw error;
      shouldShow=data===true;
    }catch(error){
      console.error("Could not sync the Question of the Day popup state.",error);
      message("daily-question-status",`Cross-device popup sync is unavailable: ${error.message}. Apply migration 16 to enable it.`,true);
      try{
        const localKey=`medstudy:daily-question-popup:${userId}:${date}`,alreadyShown=localStorage.getItem(localKey)===date;
        if(!alreadyShown)localStorage.setItem(localKey,date);
        shouldShow=manualRequest||!alreadyShown;
      }catch(storageError){console.warn("Could not save the local Question of the Day popup state.",storageError);shouldShow=true}
    }finally{
      if(dailyQuestionPopupClaimKey===key)dailyQuestionPopupClaimKey="";
    }
    if(currentUser?.id!==userId||dailyQuestion?.question_date!==date)return;
    if(shouldShow||manualRequest)dailyQuestionPopupClaimedKey=key;
  }
  if(automatic&&!shouldShow&&dailyQuestionPopupManualKey!==key){dailyQuestionPopupPending=false;return}
  if(hasOpenPopup()){
    dailyQuestionPopupPending=true;maybeOpenNextAutomaticPopup();return;
  }
  dailyQuestionPopupPending=false;dailyQuestionPopupManualKey="";
  modal.classList.add("is-open");modal.setAttribute("aria-hidden","false");document.body.classList.add("dialog-open");
  pushAppOverlayHistory("daily-question");
  $("daily-question-close").focus();
}
function closeDailyQuestionPopup(){
  const modal=$("daily-question-modal");if(!modal)return;
  modal.classList.remove("is-open");modal.setAttribute("aria-hidden","true");
  if(!document.querySelector(".streak-modal.is-open"))document.body.classList.remove("dialog-open");
  closeAppOverlayHistory("daily-question");
  maybeOpenNextAutomaticPopup();
}
function maybeOpenDailyQuestionPopup(){
  if(dailyQuestionPopupPending)maybeOpenNextAutomaticPopup();
}
async function loadDailyQuestion(force=false){
  if(!currentUser)return;
  if(!dailyQuestionFeatureAvailable||!featureEnabled("daily_question")){
    dailyQuestion=null;dailyQuestionCacheKey="";renderDailyQuestion();return;
  }
  const date=utcDateKey(),key=`${currentUser.id}:${date}`;
  if(!force&&dailyQuestionCacheKey===key){renderDailyQuestion();dailyQuestionPopupPending=!!dailyQuestion;maybeOpenDailyQuestionPopup();return}
  if(dailyQuestionLoadingKey===key)return;
  const requestId=++dailyQuestionRequestId,userId=currentUser.id;
  dailyQuestionLoadingKey=key;
  const {data,error}=await db.rpc("get_daily_question",{p_question_date:date});
  if(requestId!==dailyQuestionRequestId||currentUser?.id!==userId)return;
  dailyQuestionLoadingKey="";
  if(error){
    dailyQuestionCacheKey="";dailyQuestion=null;
    console.error("Could not load the Question of the Day.",error);
    message("daily-question-status",`Could not load today’s question: ${error.message}`,true);
    $("daily-question-date").textContent=`${formatDate(`${date}T12:00:00Z`,{dateStyle:"full",timeZone:"UTC"})} · UTC`;
    $("daily-question-content").innerHTML='<p class="muted">Today’s question could not be loaded.</p><button class="button button-outline" type="button" data-daily-question-retry>Try again</button>';
    $("daily-question-section-date").textContent=$("daily-question-date").textContent;
    $("daily-question-open").disabled=false;$("daily-question-open").textContent="Try loading today's question";
    $("daily-question-section-status").textContent="Today’s question could not be loaded. Use the button to retry.";
    return;
  }
  dailyQuestion=data||null;dailyQuestionCacheKey=key;
  message("daily-question-status","");
  renderDailyQuestion();
  dailyQuestionPopupPending=!!dailyQuestion;
  maybeOpenDailyQuestionPopup();
}
$("daily-question-modal").addEventListener("submit",async event=>{
  const form=event.target.closest("#daily-question-answer-form");
  if(!form||!dailyQuestion||dailyQuestion.answered)return;
  event.preventDefault();
  const selected=new FormData(form).get("daily-question-choice");
  if(typeof selected!=="string")return;
  const button=form.querySelector('[type="submit"]');button.disabled=true;
  const {error}=await db.rpc("submit_daily_question_answer",{
    p_question_date:dailyQuestion.question_date,p_selected_option:selected
  });
  if(error){
    button.disabled=false;
    console.error("Could not submit the Question of the Day answer.",error);
    message("daily-question-status",`Your answer could not be submitted: ${error.message}`,true);return;
  }
  await loadDailyQuestion(true);
});
$("daily-question-modal").addEventListener("click",event=>{
  if(event.target===$("daily-question-modal"))closeDailyQuestionPopup();
  if(event.target.closest("#daily-question-close"))closeDailyQuestionPopup();
  if(event.target.closest("[data-daily-question-retry]"))void loadDailyQuestion(true);
});
$("daily-question-open").addEventListener("click",()=>{
  void loadDailyQuestion().then(()=>openDailyQuestionPopup(),error=>{
    console.error("Could not open the Question of the Day.",error);
    message("daily-question-status",`Could not open today’s question: ${error.message}`,true);
  });
});
function localDateKeyInZone(timeZone=userPreferences.timeZone){
  const parts=new Intl.DateTimeFormat("en-CA",{timeZone,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
  const values=Object.fromEntries(parts.filter(part=>part.type!=="literal").map(part=>[part.type,part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}
function sanitizeUserPreferences(saved={}){
  const merged={...DEFAULT_USER_PREFERENCES,...saved};
  if(!["system","en-GB","en-US"].includes(merged.language))merged.language="system";
  try{new Intl.DateTimeFormat("en",{timeZone:merged.timeZone})}
  catch{merged.timeZone=DEFAULT_USER_PREFERENCES.timeZone}
  if(!["global","east-africa","west-africa","southern-africa","middle-east","europe","americas","asia-pacific"].includes(merged.region))merged.region="global";
  if(!["comfortable","compact"].includes(merged.density))merged.density="comfortable";
  if(!["small","medium","large"].includes(merged.textSize))merged.textSize="medium";
  if(!["none","blue-orange","monochrome"].includes(merged.colorVision))merged.colorVision="none";
  if(merged.streakMascot!=="evolving"&&!STREAK_MASCOTS.some(mascot=>mascot.id===merged.streakMascot))merged.streakMascot="evolving";
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(merged.quietStart))merged.quietStart="22:00";
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(merged.quietEnd))merged.quietEnd="07:00";
  merged.dailyPopupLimit=Math.max(1,Math.min(20,Number.parseInt(merged.dailyPopupLimit,10)||6));
  merged.quizFavorites=Array.isArray(merged.quizFavorites)
    ?[...new Set(merged.quizFavorites.filter(id=>/^\d+$/.test(String(id))).map(String))].slice(0,500)
    :[];
  merged.savedResourceIds=Array.isArray(merged.savedResourceIds)
    ?[...new Set(merged.savedResourceIds.filter(id=>/^\d+$/.test(String(id))).map(String))].slice(0,500)
    :[];
  const now=Date.now();
  merged.recentItems=Array.isArray(merged.recentItems)
    ?merged.recentItems.filter(item=>{
      const visitedAt=Date.parse(item?.visitedAt);
      return item&&["quiz","resource"].includes(item.kind)&&/^\d+$/.test(String(item.id))&&Number.isFinite(visitedAt)&&visitedAt<=now&&
        (item.kind!=="quiz"||now-visitedAt<RECENT_QUIZ_TTL);
    })
      .slice(0,8).map(item=>({kind:item.kind,id:String(item.id),visitedAt:item.visitedAt}))
    :[];
  const resourceNotes=merged.resourceNotes&&typeof merged.resourceNotes==="object"&&!Array.isArray(merged.resourceNotes)?merged.resourceNotes:{};
  merged.resourceNotes=Object.fromEntries(Object.entries(resourceNotes).filter(([id,note])=>/^\d+$/.test(id)&&typeof note==="string").slice(0,50).map(([id,note])=>[id,note.slice(0,2000)]));
  const homeSections=merged.homeSections&&typeof merged.homeSections==="object"&&!Array.isArray(merged.homeSections)?merged.homeSections:{};
  merged.homeSections=Object.fromEntries(Object.keys(DEFAULT_USER_PREFERENCES.homeSections).map(key=>[key,homeSections[key]!==false]));
  merged.focusDurationMinutes=Math.max(1,Math.min(180,Number.parseInt(merged.focusDurationMinutes,10)||25));
  merged.weeklyQuizGoal=Math.max(1,Math.min(20,Number.parseInt(merged.weeklyQuizGoal,10)||3));
  ["darkMode","reduceMotion","noAutoplay","highContrast","announcementAlerts","scheduleAlerts","quietHours","activityConsent","profileBannerPhoto"].forEach(key=>merged[key]=merged[key]!==false&&merged[key]!==0);
  return merged;
}
function loadUserPreferences(){
  const key=userPreferencesKey();
  let saved={};
  try{saved=JSON.parse(localStorage.getItem(key)||"{}")}
  catch(error){console.warn("Could not load personal settings.",error)}
  return sanitizeUserPreferences(saved);
}
async function savePersonalPreferences(updates,statusId,successText){
  if(!currentUser||currentProfileRole==="guest")return false;
  userPreferences=sanitizeUserPreferences({...userPreferences,...updates});
  let localError=null;
  try{localStorage.setItem(userPreferencesKey(),JSON.stringify(userPreferences))}
  catch(error){localError=error;console.error("Could not save personal preferences on this device.",error)}
  try{
    const {error}=await db.from("profiles").update({preferences:userPreferences}).eq("id",currentUser.id);
    if(error){
      console.error("Could not sync personal preferences to the account.",error);
      message(statusId,`Saved on this device, but account sync failed: ${error.message}`,true);
      return false;
    }
    message(statusId,localError?`Synced to your account, but device storage failed: ${localError.message}`:successText,!!localError);
    return !localError;
  }catch(error){
    console.error("Could not sync personal preferences to the account.",error);
    message(statusId,`Saved on this device, but account sync failed: ${error.message}`,true);
    return false;
  }
}
function onboardingProgressKey(){return currentUser?"medstudy:onboarding:"+currentUser.id:null}
function loadOnboardingProgress(){
  const key=onboardingProgressKey();
  if(!key)return {...DEFAULT_ONBOARDING_PROGRESS};
  try{
    const saved=JSON.parse(localStorage.getItem(key)||"{}");
    if(!saved||typeof saved!=="object"||Array.isArray(saved))throw new Error("Saved onboarding progress has an unexpected format.");
    return Object.fromEntries(Object.keys(DEFAULT_ONBOARDING_PROGRESS).map(step=>[step,saved[step]===true]));
  }catch(error){
    console.error("Could not load onboarding progress.",error);
    message("onboarding-status","Your getting-started checklist could not be loaded from this browser.",true);
    return {...DEFAULT_ONBOARDING_PROGRESS};
  }
}
function renderOnboardingChecklist(){
  const panel=$("onboarding-panel"),list=$("onboarding-steps");
  if(!panel||!list)return;
  const toggle=$("onboarding-open");
  if(!currentUser){panel.classList.add("hidden");panel.hidden=true;toggle.classList.add("hidden");toggle.hidden=true;return}
  toggle.classList.remove("hidden");toggle.hidden=false;
  const steps=[
    {id:"quizzes",title:"Explore the quiz centre",description:"Browse quizzes and see their topics and unlock details.",page:"quizzes",available:featureEnabled("quizzes")},
    {id:"task",title:"Add a study task",description:"Write down one small next step for your studies.",page:"task",available:currentProfileRole!=="guest"&&studyTasksAvailable},
    {id:"studyTools",title:"Explore Study Tools",description:"Set a weekly quiz goal and find your revision tools.",page:"study-tools",available:currentProfileRole==="member"||currentProfileRole==="admin"},
    {id:"resources",title:"Browse study resources",description:"Find notes, textbooks and videos for your courses.",page:"resources",available:currentProfileRole!=="guest"&&featureEnabled("resources")},
    {id:"progress",title:"Review your progress",description:"See your quiz results and study history.",page:"progress",available:currentProfileRole==="guest"||featureEnabled("leaderboards")||featureEnabled("practice_scores")}
  ].filter(step=>step.available&&(step.id!=="task"||userPreferences.homeSections.tasks!==false));
  const completeCount=steps.filter(step=>onboardingProgress[step.id]).length;
  const guideEnabled=onboardingProgress.enabled===true&&steps.length>0;
  panel.classList.toggle("hidden",!guideEnabled);panel.hidden=!guideEnabled;
  toggle.textContent=`Getting started: ${guideEnabled?"On":"Off"}`;
  toggle.setAttribute("aria-expanded",String(guideEnabled));
  $("onboarding-dismiss").textContent="Turn off guide";
  $("onboarding-summary").textContent=completeCount===steps.length
    ?"You're all set. You can reopen this guide any time."
    :`${completeCount} of ${steps.length} steps complete. Progress is saved on this browser for your account.`;
  $("onboarding-progress-bar").style.setProperty("--progress",String(steps.length?completeCount/steps.length:0));
  list.innerHTML=steps.map(step=>{
    const complete=onboardingProgress[step.id]===true;
    return `<li class="onboarding-step${complete?" is-complete":""}"><span class="onboarding-step-check" aria-hidden="true">${complete?"✓":""}</span><div><strong>${esc(step.title)}</strong><p>${esc(step.description)}</p></div><button class="button button-outline" type="button" ${complete?"disabled":""} ${step.page==="task"?'data-onboarding-task':'data-onboarding-page="'+esc(step.page)+'"'}>${complete?"Done":step.page==="task"?"Add task":"Open"}</button></li>`;
  }).join("");
}
function saveOnboardingProgress(updates){
  if(!onboardingProgressKey())return;
  onboardingProgress={...onboardingProgress,...updates};
  try{localStorage.setItem(onboardingProgressKey(),JSON.stringify(onboardingProgress))}
  catch(error){
    console.error("Could not save onboarding progress.",error);
    message("onboarding-status","Checklist progress could not be saved on this browser.",true);
  }
  renderOnboardingChecklist();
}
function completeOnboardingStep(step){
  if(!currentUser||onboardingProgress[step]===true)return;
  saveOnboardingProgress({[step]:true});
}
function guideTourContext(){
  return{
    userId:currentUser?.id||"",
    role:currentProfileRole,
    isAdmin,
    gemsEnabled:currentProfileGemsEnabled,
    features:{
      quizzes:featureEnabled("quizzes"),
      resources:featureEnabled("resources"),
      classes:featureEnabled("classes"),
      exams:featureEnabled("exams"),
      dailyQuestion:featureEnabled("daily_question"),
      leaderboards:featureEnabled("leaderboards"),
      practiceScores:featureEnabled("practice_scores"),
      announcements:featureEnabled("announcements"),
      scheduleReminders:featureEnabled("schedule_reminders")
    },
    preferences:userPreferences
  };
}
function prepareGuideTourStep(step){
  if(step.page&&step.page!==activeAppPage()){
    const previous=suppressAppHistory;
    suppressAppHistory=true;
    try{showPage(step.page,true)}finally{suppressAppHistory=previous}
  }
  if(step.adminTab)activateAdminTab(step.adminTab);
  if(step.tabGroup)activateWorkspaceTab(step.tabGroup,step.tab);
  if(step.scheduleView)setScheduleView(step.scheduleView);
  if(step.plannerTab)document.querySelector(`[data-planner-tab="${step.plannerTab}"]`)?.click();
  if(step.flashcardView)setFlashcardView(step.flashcardView);
  if(step.resourceTab)document.querySelector(`[data-resource-tab="${step.resourceTab}"]`)?.click();
  if(step.profileTab)document.querySelector(`[data-profile-tab="${step.profileTab}"]`)?.click();
  if(step.action==="dark-mode"){
    openSettings();
    const appearance=[...$("settings-drawer").querySelectorAll(".settings-section")]
      .find(section=>section.querySelector("summary")?.textContent.trim()==="Appearance");
    if(appearance)appearance.open=true;
  }else if($("settings-drawer").classList.contains("is-open"))closeSettings(false,false);
  return Boolean(document.querySelector(step.element));
}
window.MetrosGuideApp={
  getContext:guideTourContext,
  prepare:prepareGuideTourStep,
  showMessage:text=>message("onboarding-status",text,true)
};
window.MetrosGuideTour?.setOnStateChange(active=>{
  const button=$("guide-mode-trigger");
  button.textContent=active?"×":"?";
  button.setAttribute("aria-label",active?"Exit Guide Mode":"Start Guide Mode");
  button.title=active?"Exit the guided tour":"Start or restart the full study hub tour";
  button.setAttribute("aria-pressed",String(active));
  const homeTrigger=$("home-guide-trigger");
  homeTrigger.textContent=active?"Exit Guide Mode":"Take the full study hub tour";
  homeTrigger.setAttribute("aria-label",active?"Exit the guided tour":"Start the full study hub tour");
});
function startGuideMode({automatic=false}={}){
  if(!currentUser||!window.MetrosGuideTour)return;
  closeNavigation(false);
  if(automatic)return window.MetrosGuideTour.resume(guideTourContext());
  return window.MetrosGuideTour.toggle(guideTourContext());
}
$("guide-mode-trigger").addEventListener("click",()=>startGuideMode());
function activateWorkspaceTab(group,tabName,{focus=false}={}){
  const tabs=[...document.querySelectorAll("[data-view-group][data-view-tab]")].filter(tab=>tab.dataset.viewGroup===group);
  const panels=[...document.querySelectorAll("[data-view-group][data-view-panel]")].filter(panel=>panel.dataset.viewGroup===group);
  const selected=tabs.find(tab=>tab.dataset.viewTab===tabName);
  if(!selected)return false;
  tabs.forEach(tab=>{
    const active=tab===selected;
    tab.classList.toggle("active",active);
    tab.setAttribute("aria-selected",String(active));
    tab.tabIndex=active?0:-1;
    if(active&&focus)tab.focus();
  });
  panels.forEach(panel=>{
    const active=panel.dataset.viewPanel===tabName;
    panel.hidden=!active;
    panel.classList.toggle("hidden",!active);
  });
  if(group==="progress")$("refresh-leaderboard").classList.toggle("hidden",tabName!=="group");
  return true;
}
document.addEventListener("click",event=>{
  const tab=event.target.closest("[data-view-group][data-view-tab]");
  if(tab)activateWorkspaceTab(tab.dataset.viewGroup,tab.dataset.viewTab);
});
document.addEventListener("keydown",event=>{
  const current=event.target.closest("[data-view-group][data-view-tab]");
  if(!current||!["ArrowLeft","ArrowRight","Home","End"].includes(event.key))return;
  const tabs=[...document.querySelectorAll("[data-view-group][data-view-tab]")]
    .filter(tab=>tab.dataset.viewGroup===current.dataset.viewGroup&&!tab.hidden&&!tab.classList.contains("hidden"));
  const index=tabs.indexOf(current);
  if(index<0)return;
  event.preventDefault();
  const next=event.key==="Home"?0:event.key==="End"?tabs.length-1:
    (index+(event.key==="ArrowRight"?1:-1)+tabs.length)%tabs.length;
  activateWorkspaceTab(current.dataset.viewGroup,tabs[next].dataset.viewTab,{focus:true});
});
$("onboarding-dismiss").addEventListener("click",()=>saveOnboardingProgress({enabled:false,dismissed:true}));
$("onboarding-open").addEventListener("click",()=>{
  const enabled=onboardingProgress.enabled!==true;
  saveOnboardingProgress({enabled,dismissed:!enabled});
});
$("home-guide-trigger").addEventListener("click",()=>startGuideMode());
$("onboarding-steps").addEventListener("click",event=>{
  const taskButton=event.target.closest("[data-onboarding-task]");
  if(taskButton){showPage("home");$("study-task-title").focus();return}
  const pageButton=event.target.closest("[data-onboarding-page]");
  if(pageButton)showPage(pageButton.dataset.onboardingPage);
});
function selectedLocale(){
  return userPreferences.language==="system"?(navigator.language||"en-GB"):userPreferences.language;
}
function formatDateTime(value,options={dateStyle:"medium",timeStyle:"short"}){
  const {timeZone=userPreferences.timeZone,...formatOptions}=options;
  return new Intl.DateTimeFormat(selectedLocale(),{...formatOptions,timeZone}).format(new Date(value));
}
function formatDate(value,options={dateStyle:"medium"}){
  const {timeZone=userPreferences.timeZone,...formatOptions}=options;
  return new Intl.DateTimeFormat(selectedLocale(),{...formatOptions,timeZone}).format(new Date(value));
}
function applyUserPreferences(){
  const body=document.body;
  body.classList.toggle("theme-dark",userPreferences.darkMode);
  body.classList.toggle("density-compact",userPreferences.density==="compact");
  body.classList.toggle("text-size-small",userPreferences.textSize==="small");
  body.classList.toggle("text-size-large",userPreferences.textSize==="large");
  body.classList.toggle("reduce-motion",userPreferences.reduceMotion);
  body.classList.toggle("high-contrast",userPreferences.highContrast);
  body.dataset.colorVision=userPreferences.colorVision;
  renderHomeSectionOptions();
  applyHomeSectionPreferences();
  renderOnboardingChecklist();
  if($("focus-duration-hours")&&$("focus-duration-minutes")){
    setDurationParts(userPreferences.focusDurationMinutes,$("focus-duration-hours"),$("focus-duration-minutes"));
  }
  renderNotifications();
  applyShopPreviewOrEquipped();
  updateStreakMascots(studyStreak.current);
}
function renderHomeSectionOptions(){
  document.querySelectorAll("[data-home-section-toggle]").forEach(input=>{
    input.checked=userPreferences.homeSections[input.dataset.homeSectionToggle]!==false;
  });
}
function applyHomeSectionPreferences(){
  document.querySelectorAll("[data-home-section]").forEach(section=>{
    const key=section.dataset.homeSection;
    section.hidden=userPreferences.homeSections[key]===false||
      (key==="leaderboard"&&!featureEnabled("leaderboards"))||
      (key==="courses"&&!featureEnabled("quizzes"));
  });
}
function fillSettingsForm(){
  $("settings-language").value=userPreferences.language;
  $("settings-timezone").value=userPreferences.timeZone;
  $("settings-region").value=userPreferences.region;
  $("settings-dark-mode").checked=userPreferences.darkMode;
  $("settings-streak-mascot").value=userPreferences.streakMascot;
  $("settings-density").value=userPreferences.density;
  $("settings-text-size").value=userPreferences.textSize;
  $("settings-announcements").checked=userPreferences.announcementAlerts;
  $("settings-schedule-reminders").checked=userPreferences.scheduleAlerts;
  $("settings-quiet-enabled").checked=userPreferences.quietHours;
  $("settings-quiet-start").value=userPreferences.quietStart;
  $("settings-quiet-end").value=userPreferences.quietEnd;
  $("settings-notification-limit").value=String(userPreferences.dailyPopupLimit);
  $("settings-activity-consent").checked=userPreferences.activityConsent;
  $("settings-leaderboard-opt-in").checked=$("leaderboard-opt-in").checked;
  $("settings-reduce-motion").checked=userPreferences.reduceMotion;
  $("settings-no-autoplay").checked=userPreferences.noAutoplay;
  $("settings-high-contrast").checked=userPreferences.highContrast;
  $("settings-color-vision").value=userPreferences.colorVision;
  $("settings-device-name").textContent=`This browser · ${navigator.userAgentData?.platform||navigator.platform||"device"}`;
}
function renderBirthdayPreference(){
  const enabled=$("settings-birthday-enabled"),month=$("settings-birthday-month"),day=$("settings-birthday-day");
  if(!enabled||!month||!day)return;
  const canEdit=currentProfileRole!=="guest";
  enabled.checked=canEdit&&!!birthdayPreference?.enabled;
  month.value=birthdayPreference?.month?String(birthdayPreference.month):"";
  day.value=birthdayPreference?.day?String(birthdayPreference.day):"";
  updateBirthdayFieldState();
  const retry=$("settings-birthday-retry");
  if(retry){retry.hidden=currentProfileRole==="guest"||birthdaySettingAvailable;retry.classList.toggle("hidden",retry.hidden)}
  if(birthdaySettingAvailable)$("settings-birthday-help").textContent="Only month and day are stored privately; no birth year is collected. The celebration is shown only to you. February 29 birthdays celebrate on February 28 in non-leap years.";
}
async function loadBirthdayPreference(userId){
  if(currentProfileRole==="guest")return;
  try{
    const {data,error}=await db.from("user_birthday_preferences")
      .select("birth_month,birth_day,enabled").eq("user_id",userId).maybeSingle();
    if(currentUser?.id!==userId)return;
    if(error){
      birthdaySettingAvailable=false;
      const missingTable=error.code==="42P01"||error.code==="PGRST205"||/does not exist|schema cache/i.test(error.message||"");
      $("settings-birthday-help").textContent=missingTable
        ?"Birthday storage is not available to the app yet. Confirm migration 18 completed, then retry; if it was just applied, reload the study hub."
        :`Birthday settings could not be loaded: ${error.message}`;
      console.error("Could not load private birthday settings.",error);
    }else{
      birthdaySettingAvailable=true;
      birthdayPreference=data?{
        month:Number(data.birth_month),day:Number(data.birth_day),enabled:!!data.enabled
      }:null;
    }
  }catch(error){
    if(currentUser?.id!==userId)return;
    birthdaySettingAvailable=false;
    $("settings-birthday-help").textContent=`Birthday settings could not be loaded: ${error.message}`;
    console.error("Could not load private birthday settings.",error);
  }
  renderBirthdayPreference();
}
$("settings-birthday-retry").addEventListener("click",async event=>{
  if(!currentUser||currentProfileRole==="guest")return;
  const button=event.currentTarget,userId=currentUser.id;
  button.disabled=true;button.textContent="Checking…";
  try{await loadBirthdayPreference(userId)}
  finally{button.disabled=false;button.textContent="Retry birthday settings check"}
});
function validBirthday(month,day){
  return Number.isInteger(month)&&Number.isInteger(day)&&day>=1&&day<=daysInMonth(2000,month);
}
function updateBirthdayFieldState(){
  const enabled=$("settings-birthday-enabled"),month=$("settings-birthday-month"),day=$("settings-birthday-day");
  if(!enabled||!month||!day)return;
  const canEdit=currentProfileRole!=="guest";
  enabled.disabled=!canEdit;
  month.disabled=!canEdit||!enabled.checked;
  day.disabled=!canEdit||!enabled.checked;
}
$("settings-birthday-enabled").addEventListener("change",updateBirthdayFieldState);
function populateTimeZones(){
  const select=$("settings-timezone");
  const zones=typeof Intl.supportedValuesOf==="function"?Intl.supportedValuesOf("timeZone"):["UTC","Africa/Kampala","Africa/Nairobi","Africa/Lagos","Europe/London","Europe/Paris","America/New_York","America/Los_Angeles","Asia/Dubai","Asia/Kolkata","Asia/Tokyo","Australia/Sydney"];
  const current=DEFAULT_USER_PREFERENCES.timeZone;
  if(!zones.includes(current))zones.push(current);
  if(!zones.includes("UTC"))zones.push("UTC");
  select.innerHTML=zones.sort().map(zone=>`<option value="${esc(zone)}">${esc(zone.replace(/_/g," "))}</option>`).join("");
}
function animateCountUp(element,target,decimals=0,suffix=""){
  const value=Number(target);
  if(!element||!Number.isFinite(value))return;
  if(userPreferences.reduceMotion||window.matchMedia("(prefers-reduced-motion: reduce)").matches){element.textContent=value.toFixed(decimals)+suffix;return}
  const start=performance.now(),duration=650;
  const tick=now=>{
    const progress=Math.min(1,(now-start)/duration),eased=1-Math.pow(1-progress,3);
    element.textContent=(value*eased).toFixed(decimals)+suffix;
    if(progress<1)requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
function networkAwareFetch(input,init){
  return window.fetch(input,init).catch(error=>{
    if(error instanceof TypeError)window.dispatchEvent(new CustomEvent("medstudy:network-error",{detail:error}));
    throw error;
  });
}
function message(id,text,error=false){const e=$(id);if(e){e.textContent=text;e.classList.toggle("error",error);}}
function safeUrl(v){try{const u=new URL(v);return ["https:","http:"].includes(u.protocol)}catch{return false}}
function pageStateKey(){return currentUser?"medstudy:last-page:"+currentUser.id:null}
function authSessionKey(userId){return "medstudy:session-start:"+userId}
function notificationReadKey(){return currentUser?"medstudy:read-notifications:"+currentUser.id:null}
function calendarNoticeKey(){return currentUser?"medstudy:calendar-notifications:"+currentUser.id:null}
function notificationResetMarkerKey(){return currentUser?"medstudy:notification-reset-at:"+currentUser.id:null}
function dismissedCalendarNoticesKey(){return currentUser?"medstudy:dismissed-calendar-notices:"+currentUser.id:null}
function websiteUsageKey(){return currentUser?"medstudy:website-usage:"+currentUser.id:null}
function classPhoneAlertsKey(){return currentUser?"medstudy:phone-class-alerts:"+currentUser.id:null}
function announcementPushAlertsKey(){return currentUser?"medstudy:announcement-push-alerts:"+currentUser.id:null}
function sentClassPhoneAlertsKey(){return currentUser?"medstudy:sent-phone-class-alerts:"+currentUser.id:null}
function weekdayIndex(date=new Date()){const index=(date.getDay()+6)%7;return index>4?0:index}
function dayNumber(date=new Date()){const day=date.getDay();return day===0?7:day}
function localDateKey(date=new Date()){return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`}
function localEndOfDay(date=new Date()){return new Date(date.getFullYear(),date.getMonth(),date.getDate()+1).toISOString()}
function formatTime(value){
  if(!value)return "";
  const [hours,minutes]=value.split(":").map(Number),date=new Date();
  date.setHours(hours,minutes,0,0);
  return date.toLocaleTimeString(selectedLocale(),{hour:"numeric",minute:"2-digit"});
}
function formatDuration(milliseconds){
  const mins=Math.floor(milliseconds/60000),hours=Math.floor(mins/60),days=Math.floor(hours/24);
  if(days)return `${days}d ${hours%24}h`;
  if(hours)return `${hours}h ${mins%60}m`;
  return `${mins}m`;
}
function parseDurationParts(hoursInput,minutesInput,maxMinutes){
  const hoursText=hoursInput.value.trim(),minutesText=minutesInput.value.trim();
  if(!hoursText&&!minutesText)return {minutes:null,error:null};
  const hours=hoursText===""?0:Number(hoursText),minutes=minutesText===""?0:Number(minutesText);
  if(!Number.isInteger(hours)||hours<0||!Number.isInteger(minutes)||minutes<0||minutes>59){
    return {minutes:null,error:"Enter whole hours and minutes from 0 to 59."};
  }
  const total=hours*60+minutes;
  if(total<1||total>maxMinutes)return {minutes:null,error:`Choose a duration from 1 to ${formatDurationMinutes(maxMinutes)}.`};
  return {minutes:total,error:null};
}
function setDurationParts(totalMinutes,hoursInput,minutesInput){
  const total=Math.max(0,Number(totalMinutes)||0);
  hoursInput.value=String(Math.floor(total/60));
  minutesInput.value=String(total%60);
}
function formatDurationMinutes(totalMinutes){
  const total=Math.max(0,Math.floor(Number(totalMinutes)||0)),hours=Math.floor(total/60),minutes=total%60;
  return [hours?`${hours} hr${hours===1?"":"s"}`:"",minutes?`${minutes} min`:""].filter(Boolean).join(" ")||"0 min";
}
function loadWebsiteUsage(){
  try{const value=Number(localStorage.getItem(websiteUsageKey())||0);return Number.isFinite(value)&&value>0?value:0}
  catch(error){console.warn("Could not load website usage.",error);return 0}
}
function saveWebsiteUsage(milliseconds){
  try{localStorage.setItem(websiteUsageKey(),String(milliseconds))}
  catch(error){console.warn("Could not save website usage.",error)}
}
function loadDismissedCalendarNoticeIds(){
  try{
    const saved=JSON.parse(localStorage.getItem(dismissedCalendarNoticesKey())||"[]");
    return new Set(Array.isArray(saved)?saved.map(String):[]);
  }catch(error){console.warn("Could not load cleared reminder state.",error);return new Set()}
}
function applyActivityResetMarker(resetAt,force=false){
  if(!currentUser)return false;
  const resetTime=new Date(resetAt).getTime();
  if(!Number.isFinite(resetTime))return false;
  const markerKey=activityResetMarkerKey();
  let previousTime=0;
  try{previousTime=Number(localStorage.getItem(markerKey)||0)}
  catch(error){console.warn("Could not read the activity reset marker.",error)}
  if(!force&&resetTime<=previousTime)return false;
  try{
    localStorage.removeItem(websiteUsageKey());
    localStorage.removeItem(studyStreakCacheKey());
    localStorage.setItem(markerKey,String(resetTime));
  }catch(error){console.error("Could not clear this browser's saved activity totals.",error);return false}
  activityPendingSeconds=0;
  usageLastTick=document.visibilityState==="visible"?Date.now():null;
  studyStreak={current:0,longest:0,lastActiveDate:null,freezeUsed:false,syncStatus:"Your study data was reset. A new streak starts with your next daily check-in."};
  renderStudyStreak();renderWebsiteUsage();
  return true;
}
function applyNotificationResetMarker(resetAt,force=false){
  if(!currentUser)return false;
  const resetTime=new Date(resetAt).getTime();
  if(!Number.isFinite(resetTime))return false;
  const markerKey=notificationResetMarkerKey();
  let previousTime=0;
  try{previousTime=Number(localStorage.getItem(markerKey)||0)}
  catch(error){console.warn("Could not read the notification reset marker.",error)}
  if(!force&&resetTime<=previousTime)return false;
  const dismissed=loadDismissedCalendarNoticeIds();
  calendarNotifications.forEach(item=>{
    const createdAt=new Date(item.created_at).getTime();
    if(Number.isFinite(createdAt)&&createdAt<=resetTime)dismissed.add(String(item.id));
  });
  calendarNotifications=calendarNotifications.filter(item=>new Date(item.created_at).getTime()>resetTime);
  try{
    localStorage.setItem(markerKey,String(resetTime));
    localStorage.setItem(dismissedCalendarNoticesKey(),JSON.stringify([...dismissed].slice(-500)));
  }catch(error){console.error("Could not save the notification reset state for this browser.",error)}
  saveCalendarNotices();renderNotifications();
  return true;
}
async function recordUserActivity(eventType,page=null,activeSeconds=0){
  if(!currentUser||!db||activityLoggingUnavailable||!userPreferences.activityConsent)return;
  if(isOfflineMode()){
    if(eventType==="page_view"){
      try{await queueOfflineActivity("page_view",page)}
      catch(error){console.error("Could not save an offline activity event.",error);setOfflineStatus("Offline activity could not be saved on this device.")}
    }
    return;
  }
  try{
    const {error}=await db.from("user_activity_log").insert({
      user_id:currentUser.id,event_type:eventType,page,
      active_seconds:Math.max(0,Math.min(60,Math.floor(activeSeconds)))
    });
    if(error){
      console.error("Could not record website activity.",error);
      if(isOfflineMode()&&eventType==="page_view")await storeOfflineActivity("page_view",page);
      if(error.code==="PGRST205")activityLoggingUnavailable=true;
    }
  }catch(error){
    console.error("Could not record website activity.",error);
    if(isOfflineMode()&&eventType==="page_view")await storeOfflineActivity("page_view",page);
  }
}
async function recordActiveTime(seconds,page){
  if(!currentUser||!db||activityLoggingUnavailable||!userPreferences.activityConsent)return;
  if(isOfflineMode()){
    await storeOfflineActivity("active_time",page,seconds);
    return;
  }
  try{
    const {error}=await db.rpc("record_user_active_time",{p_active_seconds:seconds,p_page:page});
    if(error){
      console.error("Could not record active website time.",error);
      if(isOfflineMode())await storeOfflineActivity("active_time",page,seconds);
      if(error.code==="PGRST202")activityLoggingUnavailable=true;
    }
  }catch(error){
    console.error("Could not record active website time.",error);
    if(isOfflineMode())await storeOfflineActivity("active_time",page,seconds);
  }
}
function flushActivityTime(final=false){
  const writes=[];
  while(activityPendingSeconds>=60){
    activityPendingSeconds-=60;
    writes.push(recordActiveTime(60,document.querySelector(".page:not(.hidden)")?.id.replace(/^page-/,"")||null));
  }
  if(final&&activityPendingSeconds>0){
    const seconds=activityPendingSeconds;activityPendingSeconds=0;
    writes.push(recordActiveTime(seconds,document.querySelector(".page:not(.hidden)")?.id.replace(/^page-/,"")||null));
  }
  return Promise.all(writes);
}
function calendarNoticeIsCurrent(item,now=new Date()){
  const nowMs=now.getTime(),createdAt=new Date(item?.created_at).getTime(),expiresAt=new Date(item?.expires_at).getTime();
  const classDate=/^class-.+-(\d{4}-\d{2}-\d{2})-(?:start|end)$/.exec(String(item?.id||""));
  const maxAge=classDate?CLASS_NOTIFICATION_TTL:NOTIFICATION_TTL_DAYS*DAY_MILLISECONDS;
  return !!item?.id&&Number.isFinite(createdAt)&&createdAt<=nowMs&&nowMs-createdAt<maxAge&&
    (!!classDate||!item.expires_at||Number.isFinite(expiresAt)&&expiresAt>nowMs);
}
function pruneExpiredCalendarNotices(now=new Date()){
  const active=calendarNotifications.filter(item=>calendarNoticeIsCurrent(item,now));
  if(active.length===calendarNotifications.length)return false;
  calendarNotifications=active;saveCalendarNotices();return true;
}
function loadCalendarNotices(){
  try{
    const saved=JSON.parse(localStorage.getItem(calendarNoticeKey())||"[]");
    const resetAt=Number(localStorage.getItem(notificationResetMarkerKey())||0),dismissed=loadDismissedCalendarNoticeIds();
    const stored=Array.isArray(saved)?saved:[];
    calendarNotifications=stored.filter(item=>new Date(item?.created_at).getTime()>resetAt&&calendarNoticeIsCurrent(item)&&!dismissed.has(String(item.id)));
    if(calendarNotifications.length!==stored.length)saveCalendarNotices();
  }catch(error){console.warn("Could not load class and exam reminders.",error);calendarNotifications=[]}
}
function saveCalendarNotices(){
  try{localStorage.setItem(calendarNoticeKey(),JSON.stringify(calendarNotifications.slice(0,100)))}
  catch(error){console.warn("Could not save class and exam reminders.",error)}
}
function announcementIsCurrent(item,now=Date.now()){
  const createdAt=Date.parse(item?.created_at),storedExpiry=Date.parse(item?.expires_at);
  if(!Number.isFinite(createdAt)||createdAt>now)return false;
  const expiry=Math.min(createdAt+ADMIN_ANNOUNCEMENT_TTL,Number.isFinite(storedExpiry)?storedExpiry:createdAt+ADMIN_ANNOUNCEMENT_TTL);
  return expiry>now;
}
function announcementExpiresAt(item){
  const createdAt=Date.parse(item?.created_at),storedExpiry=Date.parse(item?.expires_at);
  if(!Number.isFinite(createdAt))return item?.expires_at||"";
  return new Date(Math.min(createdAt+ADMIN_ANNOUNCEMENT_TTL,Number.isFinite(storedExpiry)?storedExpiry:createdAt+ADMIN_ANNOUNCEMENT_TTL)).toISOString();
}
function pruneExpiredAnnouncements(now=Date.now()){
  const active=notifications.filter(item=>announcementIsCurrent(item,now));
  if(active.length===notifications.length)return false;
  notifications=active;
  return true;
}
function featureEnabled(key){return key==="daily_question"&&!dailyQuestionFeatureAvailable?false:featureSettings[key]!==false}
function allNotifications(){
  pruneExpiredCalendarNotices();
  pruneExpiredAnnouncements();
  const announcements=featureEnabled("announcements")&&userPreferences.announcementAlerts?notifications:[];
  const reminders=featureEnabled("schedule_reminders")&&userPreferences.scheduleAlerts?calendarNotifications:[];
  return [...announcements,...reminders].sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));
}
function insideQuietHours(){
  if(!userPreferences.quietHours)return false;
  const parts=new Intl.DateTimeFormat("en-GB",{timeZone:userPreferences.timeZone,hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date());
  const values=Object.fromEntries(parts.filter(part=>part.type!=="literal").map(part=>[part.type,Number(part.value)]));
  const current=values.hour*60+values.minute;
  const [startHour,startMinute]=userPreferences.quietStart.split(":").map(Number),[endHour,endMinute]=userPreferences.quietEnd.split(":").map(Number);
  const start=startHour*60+startMinute,end=endHour*60+endMinute;
  return start===end?true:start<end?current>=start&&current<end:current>=start||current<end;
}
function allowSchedulePopup(){
  if(insideQuietHours())return false;
  const key=`medstudy:reminder-popups:${currentUser.id}:${localDateKeyInZone()}`;
  try{
    const count=Number(localStorage.getItem(key)||0);
    if(count>=userPreferences.dailyPopupLimit)return false;
    localStorage.setItem(key,String(count+1));return true;
  }catch(error){console.warn("Could not apply reminder popup limits.",error);return true}
}
function showLiveNotice(title,body){
  if(streakCheckPending||$("streak-modal").classList.contains("is-open")){
    queuedLiveNotices.push({title,body});queuedLiveNotices=queuedLiveNotices.slice(-5);return;
  }
  const region=$("live-notice-region");
  region.innerHTML=`<article class="live-notice"><strong>${esc(title)}</strong><p>${esc(body)}</p></article>`;
  if(toastTimer)clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>{region.innerHTML=""},8000);
}
function flushQueuedLiveNotices(){
  if(streakCheckPending||$("streak-modal").classList.contains("is-open")||!queuedLiveNotices.length)return;
  const notice=queuedLiveNotices.shift();showLiveNotice(notice.title,notice.body);
  if(queuedLiveNotices.length)setTimeout(flushQueuedLiveNotices,8100);
}
function showNetworkNotice(){
  setOfflineConnectionState("offline");
}
window.addEventListener("offline",showNetworkNotice);
window.addEventListener("medstudy:network-error",showNetworkNotice);
window.addEventListener("online",()=>void handleNetworkRestored());
setOfflineConnectionState(offlineConnectionState);
function getSessionStartedAt(userId){
  const key=authSessionKey(userId);
  try{
    const saved=Number(localStorage.getItem(key));
    if(Number.isFinite(saved)&&saved>0&&saved<=Date.now())return saved;
    const startedAt=Date.now();localStorage.setItem(key,String(startedAt));return startedAt;
  }catch(error){
    console.warn("Could not read the login session age.",error);
    if(fallbackSessionUserId!==userId){fallbackSessionUserId=userId;fallbackSessionStartedAt=Date.now()}
    return fallbackSessionStartedAt;
  }
}
function clearSessionStartedAt(userId){
  if(!userId)return;
  if(fallbackSessionUserId===userId){fallbackSessionUserId=null;fallbackSessionStartedAt=null}
  try{localStorage.removeItem(authSessionKey(userId))}
  catch(error){console.warn("Could not clear the login session age.",error)}
}
function resetSessionStartedAt(userId){
  fallbackSessionUserId=userId;fallbackSessionStartedAt=Date.now();
  try{localStorage.setItem(authSessionKey(userId),String(Date.now()))}
  catch(error){console.warn("Could not save the login session age.",error)}
}
async function expireAuthSession(){
  if(!currentUser||sessionExpiryInProgress)return;
  sessionExpiryInProgress=true;
  const expiredUser=currentUser;
  try{
    const {error}=await db.auth.signOut({scope:"local"});
    if(error)throw error;
    clearSessionStartedAt(expiredUser.id);
    if(currentUser?.id===expiredUser.id)signedOut();
    showLiveNotice("Session expired","You have been logged out after 24 hours. Please log in again.");
  }catch(error){
    console.error("Could not end the expired login session.",error);
    if(currentUser?.id===expiredUser.id){
      showLiveNotice("Session expired","Could not end the saved session. Check your network connection and reload to sign in again.");
      sessionExpiryTimer=setTimeout(()=>void expireAuthSession(),60*1000);
    }
  }finally{sessionExpiryInProgress=false}
}
function startSessionExpiryTimer(userId){
  if(sessionExpiryTimer)clearTimeout(sessionExpiryTimer);
  const expiresAt=getSessionStartedAt(userId)+SESSION_MAX_AGE;
  const check=()=>{
    if(!currentUser||currentUser.id!==userId)return;
    const remaining=expiresAt-Date.now();
    if(remaining<=0){void expireAuthSession();return}
    sessionExpiryTimer=setTimeout(check,Math.min(remaining,60*1000));
  };
  check();
}
window.addEventListener("focus",()=>{
  if(currentUser&&Date.now()-getSessionStartedAt(currentUser.id)>=SESSION_MAX_AGE)void expireAuthSession();
  else if(currentUser)void syncActivityResetMarker(true);
  if(currentUser&&currentProfileRole!=="guest"){
    if(quizCompletionRefreshTimer)clearTimeout(quizCompletionRefreshTimer);
    quizCompletionRefreshTimer=setTimeout(()=>void loadAttempts(),1500);
  }
});
function addCalendarNotice(id,title,body,expiresAt){
  if(calendarNotifications.some(item=>item.id===id)||loadDismissedCalendarNoticeIds().has(String(id)))return;
  const created_at=new Date().toISOString();
  const ttl=String(id).startsWith("class-")?CLASS_NOTIFICATION_TTL:NOTIFICATION_TTL_DAYS*DAY_MILLISECONDS;
  calendarNotifications.unshift({id,title,body,created_at,expires_at:expiresAt||new Date(Date.now()+ttl).toISOString()});
  calendarNotifications=calendarNotifications.slice(0,100);
  saveCalendarNotices();renderNotifications();
  if(currentUser&&allowSchedulePopup())showLiveNotice(title,body);
}
function closeStreakCelebration(){
  const modal=$("streak-modal");if(!modal)return;
  const wasOpen=modal.classList.contains("is-open");
  modal.querySelector("[data-streak-mascot]")?.classList.remove("is-celebrating");
  modal.classList.remove("is-open");modal.setAttribute("aria-hidden","true");
  if(!document.querySelector(".streak-modal.is-open"))document.body.classList.remove("dialog-open");
  if(wasOpen)closeAppOverlayHistory("streak");
  flushQueuedLiveNotices();
  maybeOpenNextAutomaticPopup();
}
function updateStreakMascots(days,selection=userPreferences.streakMascot){
  const stages=STREAK_MASCOTS.filter(item=>Number.isFinite(item.days));
  const fireStage=[...STREAK_FIRE_STAGES].reverse().find(stage=>days>=stage.days)||STREAK_FIRE_STAGES[0];
  const evolvingFire=selection==="evolving-fire";
  const mascot=evolvingFire
    ?{symbol:"🔥",name:fireStage.name}
    :selection==="evolving"
    ?[...stages].reverse().find(item=>days>=item.days)||stages[0]
    :STREAK_MASCOTS.find(item=>item.id===selection)||stages[0];
  document.querySelectorAll("[data-streak-mascot]").forEach(element=>{
    element.textContent=mascot.symbol;
    element.title=evolvingFire?`${mascot.name} · ${Math.max(0,days)}-day streak`:`${mascot.name} study buddy`;
    element.classList.toggle("streak-mascot-fire",evolvingFire);
    if(evolvingFire){
      element.style.setProperty("--streak-fire-hue",fireStage.hue);
      element.style.setProperty("--streak-fire-glow",fireStage.glow);
    }else{
      element.style.removeProperty("--streak-fire-hue");
      element.style.removeProperty("--streak-fire-glow");
    }
  });
  return mascot;
}
function showStreakCelebration(shouldShow,wasReset=false,canRestore=wasReset){
  if(!shouldShow||!currentUser)return false;
  if(!seasonalThemeSettingReady||streakCheckPending||(seasonalCelebrationPending&&activeSeasonalTheme())){
    streakCelebrationPending=true;streakCelebrationPendingReset=wasReset;
    maybeOpenNextAutomaticPopup();return false;
  }
  const date=studyStreak.lastActiveDate||localDateKey();
  const storageKey=`medstudy:streak-celebrated:${currentUser.id}`,celebrationKey=`${storageKey}:${date}`;
  if(lastStreakCelebrationKey===celebrationKey)return false;
  lastStreakCelebrationKey=celebrationKey;
  try{
    if(localStorage.getItem(storageKey)===date)return false;
    localStorage.setItem(storageKey,date);
  }catch(error){console.warn("Could not save the streak celebration state.",error)}
  const count=studyStreak.current;
  const mascot=updateStreakMascots(count);
  const isMilestone=[365,100,50,30,14,7,3,1].includes(count);
  $("streak-modal-title").textContent=wasReset?"Let's start a new streak!":count===1?"Your first day starts today!":`${mascot.name}, that's a streak!`;
  $("streak-modal-description").textContent=studyStreak.freezeUsed
    ?`Your Streak Freeze automatically protected one missed day. Keep checking in daily to continue your ${count}-day streak.`
    :wasReset
    ?"Your previous streak ended after a missed day. Today is day one of a fresh start."
    :count===1?"You checked in today. Come back tomorrow to keep your streak going.":`You've studied on ${count} consecutive days. Your ${mascot.name.toLowerCase()} study buddy is cheering you on!`;
  $("streak-modal-milestone").textContent=isMilestone?`${count}-DAY MILESTONE`:"STREAK CHECK-IN";
  $("streak-modal-milestone").classList.toggle("is-milestone",isMilestone);
  $("streak-modal-count").textContent="0";
  $("streak-modal-status").textContent=studyStreak.syncStatus;
  const restore=$("restore-streak-gems");
  if(restore)restore.classList.toggle("hidden",!wasReset||!canRestore);
  const modal=$("streak-modal"),modalMascot=modal.querySelector("[data-streak-mascot]");
  modal.classList.add("is-open");modal.setAttribute("aria-hidden","false");document.body.classList.add("dialog-open");
  pushAppOverlayHistory("streak");
  modalMascot.classList.remove("is-celebrating");void modalMascot.offsetWidth;modalMascot.classList.add("is-celebrating");
  const countDisplay=$("streak-modal-count");
  countDisplay.classList.remove("is-celebrating");void countDisplay.offsetWidth;countDisplay.classList.add("is-celebrating");
  animateCountUp(countDisplay,count);
  playStreakSound();
  return true;
}
let streakSoundAudio=null,streakSoundUrl=null;
function setStreakSoundAudio(url){
  if(!url){streakSoundAudio=null;streakSoundUrl=null;return}
  if(url===streakSoundUrl&&streakSoundAudio)return;
  streakSoundUrl=url;
  try{
    streakSoundAudio=new Audio(url);
    streakSoundAudio.preload="auto";
    streakSoundAudio.load();
  }catch(error){
    streakSoundAudio=null;
    console.warn("Could not prepare the custom streak sound.",error);
  }
}
async function preloadStreakSound(){
  try{
    const {data,error}=await db.from("app_settings").select("value").eq("key","streak_sound_url").maybeSingle();
    if(error)throw error;
    setStreakSoundAudio(data?.value||null);
  }catch(error){console.warn("Could not preload the custom streak sound.",error)}
}
function playStreakSound(){
  if(streakSoundAudio&&streakSoundAudio.readyState>=2){
    try{
      streakSoundAudio.pause();streakSoundAudio.currentTime=0;
      const playback=streakSoundAudio.play();
      if(playback&&typeof playback.catch==="function")playback.catch(error=>console.info("Browser blocked the custom streak sound.",error));
      return;
    }catch(error){console.info("Could not play the custom streak sound.",error);return}
  }
  try{
    const context=new (window.AudioContext||window.webkitAudioContext)();
    const oscillator=context.createOscillator(),gain=context.createGain();
    oscillator.type="sine";oscillator.frequency.setValueAtTime(660,context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(880,context.currentTime+.12);
    gain.gain.setValueAtTime(.0001,context.currentTime);gain.gain.exponentialRampToValueAtTime(.12,context.currentTime+.02);
    gain.gain.exponentialRampToValueAtTime(.0001,context.currentTime+.35);
    oscillator.connect(gain);gain.connect(context.destination);oscillator.start();oscillator.stop(context.currentTime+.36);
    oscillator.onended=()=>{void context.close()};
  }catch(error){console.info("Browser autoplay blocked the streak chime.",error)}
}
function playAchievementRewardSound(){
  try{
    const context=new (window.AudioContext||window.webkitAudioContext)(),gain=context.createGain(),now=context.currentTime;
    gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.14,now+.025);gain.gain.exponentialRampToValueAtTime(.0001,now+.48);
    gain.connect(context.destination);
    [784,988,1175].forEach((frequency,index)=>{
      const oscillator=context.createOscillator(),start=now+index*.1;
      oscillator.type="triangle";oscillator.frequency.setValueAtTime(frequency,start);
      oscillator.connect(gain);oscillator.start(start);oscillator.stop(start+.2);
      if(index===2)oscillator.onended=()=>{void context.close()};
    });
  }catch(error){console.info("Browser autoplay blocked the achievement reward sound.",error)}
}
function animateAchievementReward(card){
  if(!card||userPreferences.reduceMotion||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  card.classList.remove("is-rewarding");void card.offsetWidth;card.classList.add("is-rewarding");
  setTimeout(()=>card.classList.remove("is-rewarding"),850);
}
function renderStudyStreak(){
  const current=Math.max(0,Number(studyStreak.current)||0),longest=Math.max(current,Number(studyStreak.longest)||0);
  const mascot=updateStreakMascots(current);
  $("streak-chip-count").textContent=String(current);
  $("streak-current-count").textContent="0";$("streak-best-count").textContent="0";
  animateCountUp($("streak-current-count"),current);animateCountUp($("streak-best-count"),longest);
  $("streak-last-date").textContent=studyStreak.lastActiveDate
    ?new Intl.DateTimeFormat(selectedLocale(),{dateStyle:"medium",timeZone:"UTC"}).format(new Date(`${studyStreak.lastActiveDate}T12:00:00Z`))
    :"—";
  $("streak-summary").textContent=current
    ?`${current} consecutive day${current===1?"":"s"} so far. Your ${mascot.name.toLowerCase()} buddy is cheering you on; your longest streak is ${longest} day${longest===1?"":"s"}.`
    :"Visit each day to meet your study buddy and start building a streak.";
  const progress=current?current%7||7:0;
  $("streak-progress-fill").style.setProperty("--progress",String(progress/7));
  $("streak-progress").querySelector('[role="progressbar"]').setAttribute("aria-valuenow",String(progress));
  $("streak-sync-status").textContent=studyStreak.syncStatus;
  renderProfileMetrics();
}
function recordLocalStudyDay(){
  const today=localDateKeyInZone(),key=studyStreakCacheKey();
  let previous=null,storageAvailable=true;
  try{previous=JSON.parse(localStorage.getItem(key)||"null")}
  catch(error){storageAvailable=false;console.warn("Could not read the local study streak.",error)}
  let current=1,longest=Number(previous?.longest)||0,reset=false,shouldShow=true;
  if(previous?.lastActiveDate){
    const gap=Math.round((Date.parse(`${today}T00:00:00Z`)-Date.parse(`${previous.lastActiveDate}T00:00:00Z`))/DAY_MILLISECONDS);
    if(gap===0){current=Number(previous.current)||1;shouldShow=false}
    else if(gap===1)current=(Number(previous.current)||0)+1;
    else{reset=(Number(previous.current)||0)>0;current=1}
  }
  longest=Math.max(longest,current);
  try{localStorage.setItem(key,JSON.stringify({current,longest,lastActiveDate:today,syncSource:"local"}))}
  catch(error){storageAvailable=false;console.warn("Could not save the local study streak.",error)}
  return {current,longest,lastActiveDate:today,shouldShow,streakReset:reset,storageAvailable};
}
async function loadStudyStreak(){
  if(!currentUser||currentProfileRole==="guest")return;
  void preloadStreakSound();
  const userId=currentUser.id;
  try{
    const {data,error}=await db.rpc("record_daily_study_streak",{p_time_zone:userPreferences.timeZone});
    if(error)throw error;
    if(currentUser?.id!==userId)return;
    const row=Array.isArray(data)?data[0]:data;
    if(!row)throw new Error("The streak service returned no result.");
    studyStreak={
      current:Number(row.current_streak)||0,longest:Number(row.longest_streak)||0,
      lastActiveDate:row.last_active_date||null,freezeUsed:!!row.freeze_used,syncStatus:"Synced across your devices."
    };
    let alreadyWelcomedToday=false;
    try{
      const cachedStreak=JSON.parse(localStorage.getItem(studyStreakCacheKey())||"null");
      alreadyWelcomedToday=cachedStreak?.lastActiveDate===studyStreak.lastActiveDate&&cachedStreak?.syncSource!=="local";
    }
    catch(storageError){console.warn("Could not check the local streak welcome state.",storageError)}
    try{localStorage.setItem(studyStreakCacheKey(),JSON.stringify({current:studyStreak.current,longest:studyStreak.longest,lastActiveDate:studyStreak.lastActiveDate,syncSource:"cloud"}))}
    catch(storageError){console.warn("Could not cache the study streak.",storageError)}
    renderStudyStreak();showStreakCelebration(!!row.should_show&&!alreadyWelcomedToday,!!row.streak_reset);
  }catch(error){
    if(currentUser?.id!==userId)return;
    console.error("Could not sync the study streak.",error);
    const local=recordLocalStudyDay();
    const syncMessage=!local.storageAvailable
      ?"Browser storage is unavailable, so the streak may not persist."
      :error.code==="PGRST202"||error.code==="PGRST205"
      ?"Run the latest schema.sql to enable cross-device streaks."
      :"Cloud sync failed: "+error.message;
    studyStreak={current:local.current,longest:local.longest,lastActiveDate:local.lastActiveDate,freezeUsed:false,syncStatus:`This streak is stored on this browser only. ${syncMessage}`};
    renderStudyStreak();showStreakCelebration(local.shouldShow,local.streakReset,false);
  }finally{if(currentUser?.id===userId){streakCheckPending=false;flushQueuedLiveNotices();maybeOpenNextAutomaticPopup()}}
}
function loadSentPhoneAlertIds(){
  try{const saved=JSON.parse(localStorage.getItem(sentClassPhoneAlertsKey())||"[]");return new Set(Array.isArray(saved)?saved.map(String):[])}
  catch(error){console.warn("Could not load sent phone alert state.",error);return new Set()}
}
async function showClassBrowserNotification(title,options){
  if(!("serviceWorker" in navigator))throw new Error("This browser does not support service-worker notifications.");
  const registration=await navigator.serviceWorker.getRegistration();
  if(!registration?.active||typeof registration.showNotification!=="function"){
    throw new Error("The notification service worker is not active. Reload the page and try again.");
  }
  await registration.showNotification(title,options);
}
async function showPhoneClassNotice(id,title,body){
  if(!featureEnabled("phone_class_notifications")||!featureEnabled("classes"))return;
  try{
    if(localStorage.getItem(classPhoneAlertsKey())!=="true"||!("Notification" in window)||Notification.permission!=="granted")return;
    const sent=loadSentPhoneAlertIds();if(sent.has(id)||pendingPhoneAlerts.has(id))return;
    pendingPhoneAlerts.add(id);
    const options={body,tag:id,icon:"./icon-192.png",badge:"./notification-badge.png",data:{url:"./",page:"classes"}};
    try{
      await showClassBrowserNotification(title,options);
      sent.add(id);localStorage.setItem(sentClassPhoneAlertsKey(),JSON.stringify([...sent].slice(-100)));
    }finally{pendingPhoneAlerts.delete(id)}
  }catch(error){console.warn("Could not send a phone class notification.",error)}
}
function updateClassNotificationControls(){
  const button=$("enable-class-phone-notifications");if(!button||!currentUser)return;
  const enabled=featureEnabled("phone_class_notifications");
  let optedIn=false;try{optedIn=localStorage.getItem(classPhoneAlertsKey())==="true"}catch(error){console.warn("Could not read phone notification preference.",error)}
  const notificationSupported="Notification" in window,serviceWorkerSupported="serviceWorker" in navigator;
  button.disabled=!enabled||(!optedIn&&(!notificationSupported||!window.isSecureContext||!serviceWorkerSupported));
  button.textContent=optedIn?"Disable phone class alerts":"Enable phone class alerts";
  $("class-notification-status").textContent=!enabled?"Phone alerts are disabled by the administrator."
    :!notificationSupported?"This browser does not support phone notifications."
    :!window.isSecureContext?"Phone notifications require a secure (HTTPS) connection."
    :!serviceWorkerSupported?"This browser does not support service-worker notifications."
    :Notification.permission==="denied"?"Notifications are blocked by your browser or operating system. Allow them for this site in browser settings; METROS Study Hub cannot bypass that."
    :optedIn?"Alerts are enabled on this browser while METROS Study Hub is open. Closed-app delivery also requires the class push scheduler.":"Allow notifications to receive class start/end alerts while the hub is open.";
}
function announcementPushAlertsEnabled(){
  try{return localStorage.getItem(announcementPushAlertsKey())==="true"}
  catch(error){console.warn("Could not read announcement notification preference.",error);return false}
}
function updateAnnouncementPushControls(){
  const button=$("enable-announcement-push");if(!button||!currentUser)return;
  const optedIn=announcementPushAlertsEnabled();
  const notificationSupported="Notification" in window;
  const serviceWorkerSupported="serviceWorker" in navigator;
  const pushSupported="PushManager" in window;
  button.disabled=currentProfileRole==="guest"||(!optedIn&&(!featureEnabled("announcements")||!userPreferences.announcementAlerts||
    !notificationSupported||!window.isSecureContext||!serviceWorkerSupported||!pushSupported));
  button.textContent=optedIn?"Disable announcement device notifications":"Enable announcement device notifications";
  $("announcement-push-status").textContent=currentProfileRole==="guest"?"Device announcement notifications are available to members."
    :!featureEnabled("announcements")?"Group announcements are disabled by the administrator."
    :!userPreferences.announcementAlerts?"Turn on Group announcements in Settings to enable device notifications."
    :!notificationSupported?"This browser does not support notifications."
    :!window.isSecureContext?"Device notifications require a secure (HTTPS) connection."
    :!serviceWorkerSupported||!pushSupported?"This browser does not support Web Push notifications."
    :Notification.permission==="denied"?"Notifications are blocked by your browser or operating system. Allow them for this site in browser settings."
    :optedIn?"Enabled on this device. New group announcements can arrive while the hub is closed."
    :"Enable this device to receive group announcements as notifications.";
}
function phoneClassAlertsEnabled(){
  try{return featureEnabled("phone_class_notifications")&&localStorage.getItem(classPhoneAlertsKey())==="true"}
  catch(error){console.warn("Could not read phone notification preference.",error);return false}
}
async function toggleClassPhoneNotifications(){
  if(!featureEnabled("phone_class_notifications"))return;
  try{
    if(localStorage.getItem(classPhoneAlertsKey())==="true"){
      if(announcementPushAlertsEnabled()){
        if("serviceWorker" in navigator&&"PushManager" in window){
          const registration=await navigator.serviceWorker.ready;
          const subscription=await registration.pushManager.getSubscription();
          if(subscription){
            const {error}=await db.from("push_subscriptions").update({class_enabled:false,class_time_zone:null})
              .eq("user_id",currentUser.id).eq("endpoint",subscription.endpoint);
            if(error)throw error;
          }
        }
      }else await unsubscribeFromWebPush();
      localStorage.removeItem(classPhoneAlertsKey());updateClassNotificationControls();
      message("class-notification-status","Phone alerts have been disabled.");
      return;
    }
    if(!("Notification" in window)){message("class-notification-status","This browser does not support phone notifications.",true);return}
    if(!window.isSecureContext){message("class-notification-status","Phone notifications require a secure (HTTPS) connection.",true);return}
    if(!("serviceWorker" in navigator)){message("class-notification-status","This browser does not support service-worker notifications.",true);return}
    const permission=Notification.permission==="granted"? "granted" : await Notification.requestPermission();
    if(permission!=="granted"){message("class-notification-status","Notification permission was not granted. Allow notifications for this site in browser or phone settings, then try again.",true);return}
    await showClassBrowserNotification("Class alerts enabled",{
      body:"You will be notified when a scheduled class starts or ends while METROS Study Hub is open.",
      icon:"./icon-192.png",badge:"./notification-badge.png",data:{url:"./",page:"classes"}
    });
    localStorage.setItem(classPhoneAlertsKey(),"true");
    updateClassNotificationControls();
    const pushRegistered=await subscribeToWebPush({
      classEnabled:true,
      classTimeZone:Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC"
    });
    message("class-notification-status",pushRegistered
      ?"Browser alerts are enabled. Closed-app class delivery also requires the server scheduler to be deployed."
      :"Browser alerts are enabled while the hub is open. Closed-app Web Push could not be registered on this device.");
  }catch(error){
    console.error("Could not enable phone class notifications.",error);updateClassNotificationControls();
    message("class-notification-status","Could not enable notifications: "+error.message,true);
  }
}
async function toggleAnnouncementPushNotifications(){
  if(!currentUser||currentProfileRole==="guest")return;
  const preferenceKey=announcementPushAlertsKey();
  try{
    if(announcementPushAlertsEnabled()){
      const registration=await navigator.serviceWorker.ready;
      const subscription=await registration.pushManager.getSubscription();
      if(subscription){
        if(localStorage.getItem(classPhoneAlertsKey())==="true"){
          const {error}=await db.from("push_subscriptions").update({announcement_enabled:false})
            .eq("user_id",currentUser.id).eq("endpoint",subscription.endpoint);
          if(error)throw error;
        }else{
          const {error}=await db.from("push_subscriptions").delete()
            .eq("user_id",currentUser.id).eq("endpoint",subscription.endpoint);
          if(error)throw error;
          await subscription.unsubscribe();
        }
      }
      localStorage.removeItem(preferenceKey);
      updateAnnouncementPushControls();
      message("announcement-push-status","Announcement notifications are disabled on this device.");
      return;
    }
    if(!featureEnabled("announcements")||!userPreferences.announcementAlerts){
      message("announcement-push-status","Turn on Group announcements in Settings before enabling device notifications.",true);return;
    }
    if(!("Notification" in window)){message("announcement-push-status","This browser does not support notifications.",true);return}
    if(!window.isSecureContext){message("announcement-push-status","Device notifications require a secure (HTTPS) connection.",true);return}
    if(!("serviceWorker" in navigator)||!("PushManager" in window)){
      message("announcement-push-status","This browser does not support Web Push notifications.",true);return;
    }
    const permission=Notification.permission==="granted"?"granted":await Notification.requestPermission();
    if(permission!=="granted"){
      message("announcement-push-status","Notification permission was not granted. Allow notifications in browser or device settings, then try again.",true);return;
    }
    await showClassBrowserNotification("Group announcements enabled",{
      body:"This device can now receive group announcements from METROS Study Hub.",
      icon:"./icon-192.png",badge:"./notification-badge.png",data:{url:"./",page:"notifications"}
    });
    const subscribed=await subscribeToWebPush({
      announcementEnabled:true,statusId:"announcement-push-status",throwOnFailure:true
    });
    if(!subscribed){
      message("announcement-push-status","Web Push is not configured yet. Ask your administrator to finish the setup steps in README.md.",true);
      return;
    }
    localStorage.setItem(preferenceKey,"true");
    updateAnnouncementPushControls();
    message("announcement-push-status","Enabled on this device. Group announcements can arrive while the hub is closed.");
  }catch(error){
    console.error("Could not update announcement device notifications.",error);
    updateAnnouncementPushControls();
    message("announcement-push-status","Could not enable announcement notifications: "+error.message,true);
  }
}
function urlBase64ToUint8Array(base64String){
  const padding="=".repeat((4-(base64String.length%4))%4);
  const base64=(base64String+padding).replace(/-/g,"+").replace(/_/g,"/");
  const raw=window.atob(base64);
  return Uint8Array.from([...raw].map(character=>character.charCodeAt(0)));
}
async function loadWebPushPublicKey(){
  if(webPushPublicKey)return webPushPublicKey;
  try{
    const {data,error}=await db.from("app_settings").select("value").eq("key","web_push_vapid_public_key").maybeSingle();
    if(error)throw error;
    if(typeof data?.value==="string")webPushPublicKey=data.value.trim();
  }catch(error){
    console.warn("Could not load the Web Push public key.",error);
    throw error;
  }
  return webPushPublicKey;
}
async function subscribeToWebPush(options={}){
  if(!currentUser||!("serviceWorker" in navigator)||!("PushManager" in window))return false;
  const statusId=options.statusId||"class-notification-status";
  try{
    const publicKey=await loadWebPushPublicKey();
    if(!publicKey||publicKey==="YOUR_VAPID_PUBLIC_KEY")return false;
    const registration=await navigator.serviceWorker.ready;
    let subscription=await registration.pushManager.getSubscription();
    if(!subscription){
      subscription=await registration.pushManager.subscribe({
        userVisibleOnly:true,
        applicationServerKey:urlBase64ToUint8Array(publicKey)
      });
    }
    const subscriptionData=subscription.toJSON();
    const endpoint=subscriptionData.endpoint;
    const p256dh=subscriptionData.keys?.p256dh;
    const auth=subscriptionData.keys?.auth;
    if(!endpoint||!p256dh||!auth)throw new Error("The browser returned an incomplete push subscription.");
    const {data:existingSubscription,error:existingSubscriptionError}=await db.from("push_subscriptions")
      .select("announcement_enabled,class_enabled,class_time_zone").eq("user_id",currentUser.id).eq("endpoint",endpoint).maybeSingle();
    if(existingSubscriptionError)throw existingSubscriptionError;
    const announcementEnabled=typeof options.announcementEnabled==="boolean"
      ?options.announcementEnabled:existingSubscription?.announcement_enabled===true;
    const classEnabled=typeof options.classEnabled==="boolean"
      ?options.classEnabled:existingSubscription?.class_enabled===true;
    const subscriptionRecord={
      user_id:currentUser.id,
      endpoint,
      p256dh,
      auth,
      announcement_enabled:announcementEnabled,
      class_enabled:classEnabled,
      class_time_zone:classEnabled
        ?options.classTimeZone||existingSubscription?.class_time_zone||Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC"
        :existingSubscription?.class_time_zone||null,
      user_agent:navigator.userAgent,
      updated_at:new Date().toISOString()
    };
    const {error}=await db.from("push_subscriptions").upsert(subscriptionRecord,{
      onConflict:"user_id,endpoint"
    });
    if(error)throw error;
    return true;
  }catch(error){
    console.error("Could not register closed-app Web Push.",error);
    if(options.throwOnFailure)throw error;
    message(statusId,"Could not register device notifications: "+error.message,true);
    return false;
  }
}
async function unsubscribeFromWebPush(){
  try{
    const registration=await navigator.serviceWorker.ready;
    const subscription=await registration.pushManager.getSubscription();
    if(subscription){
      const endpoint=subscription.endpoint;
      await db.from("push_subscriptions").delete().eq("user_id",currentUser.id).eq("endpoint",endpoint);
      await subscription.unsubscribe();
    }
  }catch(error){
    console.warn("Could not remove the Web Push subscription.",error);
  }
}
function loadNotificationReadIds(){
  const key=notificationReadKey();if(!key)return new Set();
  try{const saved=JSON.parse(localStorage.getItem(key)||"[]");return new Set(Array.isArray(saved)?saved.map(String):[])}
  catch(error){console.warn("Could not load notification read state.",error);return new Set()}
}
function saveNotificationReadIds(){
  const key=notificationReadKey();if(!key)return;
  try{localStorage.setItem(key,JSON.stringify([...notificationReadIds]))}
  catch(error){console.warn("Could not save notification read state.",error)}
}
function saveLastPage(page){
  const key=pageStateKey();if(!key)return;
  try{localStorage.setItem(key,JSON.stringify({page,savedAt:Date.now()}))}
  catch(error){console.warn("Could not save the last visited page.",error)}
}
function getLastPage(){
  if(new URLSearchParams(location.search).get("open")==="classes"&&currentProfileRole!=="guest"){
    history.replaceState(history.state,"",location.pathname+location.hash);
    return "classes";
  }
  const key=pageStateKey();if(!key)return "home";
  try{
    const saved=JSON.parse(localStorage.getItem(key)||"null"),age=saved?Date.now()-saved.savedAt:Infinity;
    const allowed=["home","quizzes","classes","progress","resources","profile","admin"];
    if(!saved||!allowed.includes(saved.page)||!Number.isFinite(age)||age<0||age>PAGE_STATE_TTL){
      localStorage.removeItem(key);return "home";
    }
    if(saved.page==="admin"&&!isAdmin)return "home";
    return saved.page;
  }catch(error){console.warn("Could not restore the last visited page.",error);return "home"}
}
function courseSelects(){
  ["quiz-course-filter","resource-course-filter","score-course","admin-quiz-course","admin-resource-course","admin-class-course","admin-exam-course","admin-daily-question-course","favorite-subject"].forEach(id=>{
    const el=$(id);if(!el)return;const all=["quiz-course-filter","resource-course-filter"].includes(id);
    const optional=id==="favorite-subject";
    const courses=id==="admin-daily-question-course"
      ?["Biochemistry","Physiology","General Anatomy"]
      :COURSES;
    el.innerHTML=(all?'<option value="all">All courses</option>':"")+(optional?'<option value="">Select a subject</option>':"")+courses.map(c=>`<option>${esc(c)}</option>`).join("");
  });
}
function setProfileIdentity(name){
  const displayName=(name||"Student").trim()||"Student";
  $("user-display-name").textContent=displayName;
  document.querySelectorAll(".avatar-initials").forEach(initials=>{
    initials.textContent=displayName.split(/\s+/).slice(0,2).map(part=>part.charAt(0).toUpperCase()).join("")||"S";
  });
}
function profilePhotoKey(userId=currentUser?.id){
  return userId?`medstudy:profile-photo:${userId}`:null;
}
function invalidatePublicProfileVisuals(userId){
  publicProfileVisuals.delete(userId);
  leaderboardHtmlCache.clear();leaderboardRenderGeneration++;
  if(currentProfileRole!=="guest"&&currentUser){
    if(!$("page-progress").classList.contains("hidden"))void renderLeaderboard(true);
    if(!$("page-home").classList.contains("hidden"))void renderHomeLeaderboard();
  }
}
function profilePhotoObjectPath(userId,storedUrl){
  if(!userId||typeof storedUrl!=="string"||!storedUrl)return null;
  let path=storedUrl.split("?")[0];
  if(/^https?:\/\//i.test(path)){
    try{
      const pathname=new URL(path).pathname;
      const bucketMarker=`/${PROFILE_PHOTO_BUCKET}/`;
      const markerIndex=pathname.indexOf(bucketMarker);
      if(markerIndex<0)return null;
      path=pathname.slice(markerIndex+bucketMarker.length);
    }catch(error){console.warn("Could not parse a stored profile-photo URL.",error);return null}
  }
  if(path===`${userId}/avatar.webp`)return path;
  return null;
}
async function signedProfilePhotoUrl(userId,storedUrl){
  const path=profilePhotoObjectPath(userId,storedUrl);
  if(!path||currentProfileRole==="guest")return null;
  const cached=profilePhotoUrlCache.get(path);
  if(cached&&cached.expiresAt>Date.now()+30000)return cached.url;
  const {data,error}=await db.storage.from(PROFILE_PHOTO_BUCKET).createSignedUrl(path,3600);
  if(error)throw error;
  const expiresAt=Date.now()+3570000;
  profilePhotoUrlCache.set(path,{url:data.signedUrl,expiresAt});
  return data.signedUrl;
}
function shopItem(itemId){
  return (window.SHOP_CATALOG||[]).find(item=>item.id===itemId)||null;
}
function avatarTitle(profile){
  const equipped=profile?.equipped_items||{};
  const title=shopItem(equipped.title);
  return title?.slot==="title"?title:null;
}
function avatarProfileFor(userId,providedProfile){
  const profile=providedProfile||(userId===currentUser?.id?currentProfileVisuals:publicProfileVisuals.get(userId))||{};
  const isCurrentProfile=providedProfile===currentProfileVisuals||providedProfile===publicProfileVisuals.get(userId);
  return activeShopPreview&&activeShopPreview.userId===userId&&activeShopPreview.profile&&(!providedProfile||isCurrentProfile)
    ?activeShopPreview.profile:profile;
}
function avatarMarkup(name,userId,className="member-avatar",providedProfile=null){
  const displayName=(name||"Student").trim()||"Student";
  const initials=displayName.split(/\s+/).slice(0,2).map(part=>part.charAt(0).toUpperCase()).join("")||"S";
  const profile=avatarProfileFor(userId,providedProfile);
  const equipped=profile.equipped_items&&typeof profile.equipped_items==="object"?profile.equipped_items:{};
  const preset=MEDICAL_AVATAR_PRESETS.find(item=>item.id===equipped.avatar);
  const outfit=shopItem(equipped.outfit||equipped.scrubs);
  const accessory=shopItem(equipped.accessory);
  const frame=shopItem(equipped.frame);
  const photoUrl=typeof profile.avatar_url==="string"&&/^https:\/\//i.test(profile.avatar_url)?profile.avatar_url:null;
  const localPhoto=userId===currentUser?.id&&typeof profile.avatar_url==="string"&&/^data:image\/(?:png|jpeg|webp|gif);base64,/i.test(profile.avatar_url)?profile.avatar_url:null;
  const photo=photoUrl||localPhoto;
  const fallback=preset
    ?`<span class="avatar-symbol" style="--avatar-color:${preset.color}" aria-label="${esc(preset.label)}">${preset.symbol}</span>`
    :`<span class="avatar-initials">${esc(initials)}</span>`;
  const fallbackImage=photoUrl&&userId===currentUser?.id&&profilePhotoFallback?` data-fallback="${esc(profilePhotoFallback)}"`:"";
  const frameColor=frame?.color||"transparent";
  const frameClass=frame?` avatar-frame-${esc(frame.id)}`:"";
  const outfitMark=outfit?`<span class="avatar-cosmetic avatar-outfit" style="--cosmetic-color:${outfit.color||"#087f8c"}" title="${esc(outfit.name)}" aria-hidden="true">${outfit.symbol||"🥼"}</span>`:"";
  const accessoryMark=accessory?`<span class="avatar-cosmetic avatar-accessory" style="--cosmetic-color:${accessory.color||"#087f8c"}" title="${esc(accessory.name)}" aria-hidden="true">${accessory.symbol||"✦"}</span>`:"";
  return `<span class="${esc(className)} avatar-mark${frame?" has-frame":""}${frameClass}${photo?" has-photo":""}" style="--avatar-frame:${frameColor};--avatar-bg:${outfit?.color||preset?.color||"var(--mint)"}" aria-hidden="true"><span class="avatar-fallback">${fallback}</span>${photo?`<img class="avatar-image" src="${esc(photo)}" alt="" loading="lazy"${fallbackImage} onerror="if(this.dataset.fallback){this.src=this.dataset.fallback;this.dataset.fallback=''}else{this.parentElement.classList.remove('has-photo');this.remove()}">`:""}${outfitMark}${accessoryMark}</span>`;
}
function setProfilePhoto(photo,fallbackPhoto=null){
  const validPhoto=typeof photo==="string"&&(/^data:image\/(?:png|jpeg|webp|gif);base64,/i.test(photo)||/^https:\/\/[^"\s]+$/i.test(photo));
  profilePhotoFallback=fallbackPhoto;
  currentProfileVisuals.avatar_url=validPhoto?photo:null;
  renderCurrentAvatar();
  const cover=$("profile-cover-image");
  if(cover){
    const showPhoto=validPhoto&&userPreferences.profileBannerPhoto;
    cover.classList.toggle("hidden",!showPhoto);
    if(showPhoto){cover.onerror=()=>{if(profilePhotoFallback){cover.onerror=null;cover.src=profilePhotoFallback}else cover.classList.add("hidden")};cover.src=photo}
    else cover.removeAttribute("src");
  }
}
function renderCurrentAvatar(){
  const displayName=$("display-name")?.value||currentUser?.user_metadata?.full_name||"Student";
  const visualProfile=avatarProfileFor(currentUser?.id,currentProfileVisuals);
  const markup=avatarMarkup(displayName,currentUser?.id,"profile-avatar-art",visualProfile);
  document.querySelectorAll(".user-avatar,.home-profile-avatar,.profile-avatar").forEach(element=>{element.innerHTML=markup});
  const title=avatarTitle(visualProfile);
  const titleElement=$("profile-hero-title");
  if(titleElement){
    titleElement.textContent=title?`${title.symbol||""} ${title.name}`.trim():"";
    if(title?.color)titleElement.style.setProperty("--title-color",title.color);else titleElement.style.removeProperty("--title-color");
    titleElement.classList.toggle("hidden",!title);
  }
}
function renderProfileOverview(){
  const name=$("display-name").value.trim()||"Student";
  const className=$("class-name").value.trim()||"Not set";
  const school=$("medical-school").value.trim()||"Not set";
  const interest=$("specialty-interest").value.trim()||"Not set";
  $("profile-hero-name").textContent=name;
  $("profile-hero-academic").innerHTML=`${esc(school==="Not set"?"Medical school not set":school)} <span aria-hidden="true">·</span> ${esc(className==="Not set"?"Year of study not set":className)}`;
  $("profile-hero-interest").textContent=interest==="Not set"?"Specialty interest not set":`Clinical interest: ${interest}`;
  $("profile-overview-school").textContent=school;
  $("profile-overview-class").textContent=className;
  $("profile-overview-interest").textContent=interest;
}
function loadProfilePhoto(userId){
  return loadProfilePhotoForUser(userId,null);
}
async function loadProfilePhotoForUser(userId,storedUrl){
  let localPhoto=null;
  try{
    localPhoto=localStorage.getItem(profilePhotoKey(userId));
    if(localPhoto&&!/^data:image\/(?:png|jpeg|webp|gif);base64,/i.test(localPhoto)){
      console.warn("Saved profile photo has an unsupported format.");
      message("profile-photo-message","Your saved profile picture could not be displayed. Choose a new image or remove it.",true);
      localPhoto=null;
    }
    if(isOfflineMode()){
      setProfilePhoto(localPhoto);
      return;
    }
    const remotePhoto=await signedProfilePhotoUrl(userId,storedUrl);
    if(currentUser?.id!==userId)return;
    setProfilePhoto(remotePhoto||localPhoto,remotePhoto?localPhoto:null);
  }catch(error){
    console.warn("Could not load the saved profile picture.",error);
    message("profile-photo-message","Could not load your saved profile picture from this browser.",true);
    if(currentUser?.id===userId)setProfilePhoto(localPhoto);
  }
}
const MEDICAL_AVATAR_PRESETS=[
  {id:"doctor-teal",label:"Doctor",symbol:"👨‍⚕️",color:"#087f8c"},
  {id:"surgeon-navy",label:"Surgeon",symbol:"🥼",color:"#315b78"},
  {id:"nurse-rose",label:"Nurse",symbol:"👩‍⚕️",color:"#b85f89"},
  {id:"pharmacist-green",label:"Pharmacist",symbol:"👩‍🔬",color:"#287d62"},
  {id:"resident-gold",label:"Resident",symbol:"🎓",color:"#967019"},
  {id:"student-lavender",label:"Medical Student",symbol:"🧑‍⚕️",color:"#8068bd"},
  {id:"cardio-red",label:"Cardiology",symbol:"❤️",color:"#b43d4a"},
  {id:"neuro-violet",label:"Neurology",symbol:"🧠",color:"#7657a8"},
  {id:"avatar-pediatrics",label:"Pediatrics Buddy",symbol:"🧑‍⚕️",color:"#c34f82",shopItemId:"avatar-pediatrics"},
  {id:"avatar-radiology",label:"Radiology Specialist",symbol:"🩻",color:"#315b78",shopItemId:"avatar-radiology"},
  {id:"avatar-anatomy",label:"Anatomy Explorer",symbol:"🫀",color:"#a34155",shopItemId:"avatar-anatomy"},
  {id:"avatar-emergency",label:"Emergency Medic",symbol:"🚑",color:"#a83232",shopItemId:"avatar-emergency"}
];
function presetAvatarMarkup(preset,selected=false){
  return `<button type="button" class="profile-avatar-option ${selected?"is-selected":""}" role="radio" aria-checked="${selected}" data-preset-avatar="${preset.id}" style="--avatar-color:${preset.color}" title="${esc(preset.label)}"><span aria-hidden="true">${preset.symbol}</span><small>${esc(preset.label)}</small></button>`;
}
function renderPresetAvatars(){
  const box=$("profile-avatar-options");
  if(!box)return;
  const unlocked=new Set(currentProfileGemSettings.unlocked_items||[]);
  const activeAvatar=activeShopPreview?.userId===currentUser?.id?activeShopPreview.profile?.equipped_items?.avatar:selectedPresetAvatar;
  box.innerHTML=MEDICAL_AVATAR_PRESETS.filter(preset=>!preset.shopItemId||unlocked.has(preset.shopItemId)||currentProfileGemSettings.equipped_items?.avatar===preset.id)
    .map(preset=>presetAvatarMarkup(preset,activeAvatar===preset.id)).join("");
}
async function selectPresetAvatar(presetId){
  if(!currentUser)return;
  cancelShopPreview();
  const preset=MEDICAL_AVATAR_PRESETS.find(item=>item.id===presetId);
  if(!preset)return;
  if(preset.shopItemId&&!(currentProfileGemSettings.unlocked_items||[]).includes(preset.shopItemId)){
    message("profile-avatar-message","Purchase this avatar from the Gems Shop before selecting it.",true);return;
  }
  const equipped={...(currentProfileGemSettings.equipped_items||{}),avatar:presetId};
  const {error}=await db.from("profiles").update({equipped_items:equipped,avatar_url:null}).eq("id",currentUser.id);
  if(error){message("profile-avatar-message",error.message,true);return}
  selectedPresetAvatar=presetId;
  currentProfileGemSettings.equipped_items=equipped;
  currentProfileVisuals.equipped_items=equipped;
  currentProfileVisuals.avatar_url=null;
  invalidatePublicProfileVisuals(currentUser.id);
  setProfilePhoto(null);
  document.querySelectorAll(".profile-avatar-option").forEach(button=>{const selected=button.dataset.presetAvatar===presetId;button.classList.toggle("is-selected",selected);button.setAttribute("aria-checked",String(selected))});
  message("profile-avatar-message",`${preset.label} avatar selected.`);
  renderPresetAvatars();
}
$("profile-avatar-options").addEventListener("click",event=>{
  const button=event.target.closest("[data-preset-avatar]");
  if(button)void selectPresetAvatar(button.dataset.presetAvatar);
});
function renderProfileMetrics(){
  $("profile-metric-streak").textContent=`${Math.max(0,Number(studyStreak.current)||0)} days`;
  $("profile-metric-quizzes").textContent=String(attempts.length);
  $("profile-metric-courses").textContent=`${new Set(attempts.map(attempt=>attempt.course)).size} / ${COURSES.length}`;
}
function renderProfileProgression(){
  currentProfileXp=Math.max(0,Math.floor(Number(currentProfileXp)||0));
  currentProfileLevel=levelForXp(currentProfileXp);
  const levelStartXp=xpRequiredForLevel(currentProfileLevel);
  const nextLevelXp=xpRequiredForLevel(currentProfileLevel+1);
  const progress=Math.min(100,Math.max(0,100*(currentProfileXp-levelStartXp)/(nextLevelXp-levelStartXp)));
  const remainingXp=Math.max(0,nextLevelXp-currentProfileXp);
  const title=levelTitleFor(currentProfileLevel);
  $("profile-level-value").textContent=`Level ${currentProfileLevel} · ${title}`;
  $("profile-xp-value").textContent=`${currentProfileXp} XP`;
  $("profile-hero-level").textContent=`Level ${currentProfileLevel} · ${title} · ${currentProfileXp} XP`;
  $("profile-xp-progress").style.setProperty("--progress",String(progress/100));
  $("profile-level-panel").querySelector('[role="progressbar"]').setAttribute("aria-valuenow",String(Math.floor(progress)));
  $("profile-next-level").textContent=`${remainingXp} XP to Level ${currentProfileLevel+1}. Claim achievements to earn XP.`;
}
function renderNotifications(){
  pruneExpiredCalendarNotices();
  pruneExpiredAnnouncements();
  const items=allNotifications(),unreadCount=items.filter(item=>!notificationReadIds.has(String(item.id))).length;
  const badge=$("notification-badge"),toggle=$("notification-toggle");
  badge.textContent=unreadCount>99?"99+":String(unreadCount);
  badge.classList.toggle("hidden",unreadCount===0);
  toggle.setAttribute("aria-label",unreadCount?`Open notification centre, ${unreadCount} unread`:"Open notification centre");
  $("notification-summary").textContent=items.length
    ?`${unreadCount} unread • announcements and reminders appear here.`
    :"No current announcements or schedule reminders.";
  $("mark-all-read").classList.toggle("hidden",unreadCount===0);
  $("notification-list").innerHTML=items.length?items.map(item=>{
    const read=notificationReadIds.has(String(item.id));
    const expiresAt=notifications.includes(item)?announcementExpiresAt(item):item.expires_at;
    return `<article class="notification-item${read?" is-read":""}"><div class="notification-item-heading"><h3>${esc(item.title)}</h3><time datetime="${esc(item.created_at)}">${esc(formatDateTime(item.created_at))}</time></div><p>${esc(item.body)}</p><div class="notification-item-footer"><span>Expires ${esc(formatDate(expiresAt))}</span><button type="button" class="text-button" data-mark-notification="${esc(item.id)}" ${read?"disabled":""}>${read?"Read":"Mark as read"}</button></div></article>`;
  }).join(""):'<p class="notification-empty">You’re all caught up. New study-group announcements will appear here.</p>';
  renderAdminNotifications();
}
function renderAdminNotifications(){
  const list=$("admin-notification-list");if(!list)return;
  if(!isAdmin){list.textContent="";return}
  if(!notifications.length){list.innerHTML='<p class="muted">No current announcements.</p>';return}
  list.innerHTML=notifications.map(item=>`<article class="admin-notification-item"><div><h3>${esc(item.title)}</h3><p>${esc(item.body)}</p><span>Expires ${esc(formatDateTime(announcementExpiresAt(item)))}</span></div><button class="button button-light" type="button" data-delete-notification="${esc(item.id)}" aria-label="Delete announcement: ${esc(item.title)}">Delete</button></article>`).join("");
}
function renderGroupChatMessages(){
  const list=$("chat-message-list");if(!list)return;
  const wasNearBottom=list.scrollHeight-list.scrollTop-list.clientHeight<60;
  list.innerHTML=groupChatMessages.length?groupChatMessages.map(item=>{
    const mine=item.user_id===currentUser.id;
    const body=item.audio_path
      ?`<button class="chat-voice-play" type="button" data-chat-play-audio="${esc(item.audio_path)}">▶ Play voice note · ${Number(item.audio_duration_seconds)||1}s</button>`
      :`<p>${esc(item.message)}</p>`;
    return `<article class="chat-message${mine?" chat-message-mine":""}"><div class="chat-message-heading">${avatarMarkup(item.display_name,item.user_id,"chat-avatar")}<strong>${esc(item.display_name)}</strong><time datetime="${esc(item.created_at)}">${esc(formatDateTime(item.created_at,{hour:"numeric",minute:"2-digit"}))}</time></div>${body}</article>`;
  }).join(""):'<p class="chat-empty">No messages yet. Start the conversation.</p>';
  if(wasNearBottom)list.scrollTop=list.scrollHeight;
}
async function loadGroupChatMessages(){
  if(!currentUser||currentProfileRole==="guest"||!featureEnabled("group_chat"))return false;
  try{
    const {data,error}=await db.from("group_chat_messages").select("id,user_id,display_name,message,created_at,audio_path,audio_mime_type,audio_duration_seconds")
      .gt("expires_at",new Date().toISOString()).order("created_at",{ascending:false}).limit(CHAT_HISTORY_LIMIT);
    if(error)throw error;
    const nextMessages=(data||[]).reverse();
    const changed=nextMessages.length!==groupChatMessages.length||nextMessages.some((item,index)=>
      item.id!==groupChatMessages[index]?.id||item.message!==groupChatMessages[index]?.message||
      item.audio_path!==groupChatMessages[index]?.audio_path
    );
    groupChatMessages=nextMessages;
    if(changed)renderGroupChatMessages();
    return true;
  }catch(error){
    console.error("Could not load group chat.",error);
    $("chat-message-list").textContent=error.code==="PGRST205"
      ?"Run the latest schema.sql in Supabase to enable the expanded group chat."
      :"Could not load group messages: "+error.message;
    return false;
  }
}
function renderGroupChatPresence(){
  const online=groupChatPresence.filter(item=>Date.now()-new Date(item.last_seen_at).getTime()<=45000);
  $("chat-online-summary").textContent=`${online.length} member${online.length===1?"":"s"} online in chat`;
  $("chat-online-list").innerHTML=online.length?online.slice(0,12).map(item=>
    `<span class="chat-online-member${item.user_id===currentUser?.id?" is-self":""}">${avatarMarkup(item.display_name,item.user_id,"chat-avatar")}<span class="chat-online-dot" aria-hidden="true"></span>${esc(item.display_name)}${item.user_id===currentUser?.id?" (you)":""}</span>`
  ).join(""):'<span class="muted">No members are active in chat right now.</span>';
  const typing=online.filter(item=>item.user_id!==currentUser?.id&&item.typing_until&&new Date(item.typing_until).getTime()>Date.now());
  $("chat-typing-indicator").textContent=typing.length
    ?`${typing.slice(0,3).map(item=>item.display_name).join(", ")}${typing.length===1?" is":" are"} typing…`
    :"";
}
async function loadGroupChatPresence(){
  if(!currentUser||currentProfileRole==="guest"||!featureEnabled("group_chat"))return false;
  const cutoff=new Date(Date.now()-45000).toISOString();
  try{
    const {data,error}=await db.from("group_chat_presence").select("user_id,display_name,last_seen_at,typing_until")
      .gt("last_seen_at",cutoff).order("display_name");
    if(error)throw error;
    groupChatPresence=data||[];renderGroupChatPresence();return true;
  }catch(error){
    console.error("Could not load chat presence.",error);
    $("chat-online-summary").textContent="Online status is unavailable. Run the latest schema.sql.";
    $("chat-online-list").textContent="";
    $("chat-typing-indicator").textContent="";
    return false;
  }
}
async function updateGroupChatPresence(isTyping=false){
  if(!currentUser||currentProfileRole==="guest"||!featureEnabled("group_chat"))return false;
  try{
    const {error}=await db.from("group_chat_presence").upsert({
      user_id:currentUser.id,
      typing_until:isTyping?new Date(Date.now()+6500).toISOString():null
    },{onConflict:"user_id"});
    if(error)throw error;
    return true;
  }catch(error){console.error("Could not update chat presence.",error);return false}
}
async function removeGroupChatPresence(){
  if(!currentUser||currentProfileRole==="guest")return;
  try{
    const {error}=await db.from("group_chat_presence").delete().eq("user_id",currentUser.id);
    if(error)throw error;
  }catch(error){console.error("Could not clear chat presence.",error)}
}
async function cleanExpiredChatAudio(){
  if(!currentUser)return;
  const {error}=await db.functions.invoke("cleanup-group-chat-audio");
  if(error){
    console.error("Could not clean expired group voice notes.",error);
    message("chat-message-status","Expired voice notes could not be cleaned up. Deploy cleanup-group-chat-audio and run the latest schema.sql.",true);
  }
}
function chatVoiceMimeType(){
  const supported=["audio/webm;codecs=opus","audio/ogg;codecs=opus","audio/mp4"];
  return supported.find(type=>typeof MediaRecorder.isTypeSupported!=="function"||MediaRecorder.isTypeSupported(type))||"";
}
function updateChatRecordingStatus(){
  if(!chatRecorder||chatRecorder.state!=="recording")return;
  const seconds=Math.min(CHAT_MAX_VOICE_SECONDS,Math.floor((Date.now()-chatRecordingStartedAt)/1000));
  message("chat-message-status",`Recording voice note… ${seconds}s / ${CHAT_MAX_VOICE_SECONDS}s`);
  if(seconds>=CHAT_MAX_VOICE_SECONDS)stopChatVoiceRecording();
}
async function startChatVoiceRecording(){
  if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==="undefined"){
    message("chat-message-status","Voice recording is not supported in this browser. Try a current browser over HTTPS.",true);return;
  }
  const button=$("chat-record-voice");button.disabled=true;
  message("chat-message-status","Requesting microphone access…");
  try{
    chatRecordingStream=await navigator.mediaDevices.getUserMedia({audio:true});
    const mimeType=chatVoiceMimeType();
    chatRecorder=mimeType?new MediaRecorder(chatRecordingStream,{mimeType}):new MediaRecorder(chatRecordingStream);
    chatRecordingChunks=[];chatRecordingCancelled=false;chatRecordingStartedAt=Date.now();
    chatRecorder.addEventListener("dataavailable",event=>{if(event.data.size)chatRecordingChunks.push(event.data)});
    chatRecorder.addEventListener("stop",()=>{
      chatRecordingStream?.getTracks().forEach(track=>track.stop());chatRecordingStream=null;
      if(chatRecordingTimer){clearInterval(chatRecordingTimer);chatRecordingTimer=null}
      $("chat-stop-voice").classList.add("hidden");
      chatRecorder=null;
      if(chatRecordingCancelled){resetChatVoiceDraft();return}
      chatRecordingDurationSeconds=Math.max(1,Math.min(CHAT_MAX_VOICE_SECONDS,Math.ceil((Date.now()-chatRecordingStartedAt)/1000)));
      chatRecordingStartedAt=0;
      chatRecordingBlob=new Blob(chatRecordingChunks,{type:chatRecordingChunks[0]?.type||mimeType||"audio/webm"});
      chatRecordingChunks=[];
      if(chatRecordingBlob.size>CHAT_MAX_VOICE_BYTES){
        resetChatVoiceDraft();message("chat-message-status","That recording is larger than 5 MB. Record a shorter voice note.",true);return;
      }
      if(!chatRecordingBlob.size){resetChatVoiceDraft();message("chat-message-status","The recording was empty. Please try again.",true);return}
      if(chatRecordingUrl)URL.revokeObjectURL(chatRecordingUrl);
      chatRecordingUrl=URL.createObjectURL(chatRecordingBlob);
      $("chat-voice-preview").src=chatRecordingUrl;
      $("chat-voice-preview").classList.remove("hidden");
      $("chat-record-voice").classList.add("hidden");
      $("chat-send-voice").classList.remove("hidden");
      $("chat-discard-voice").classList.remove("hidden");
      $("chat-message-input").disabled=true;
      message("chat-message-status",`Voice note ready (${chatRecordingDurationSeconds}s). Listen before sending.`);
    });
    chatRecorder.start(250);
    $("chat-record-voice").classList.add("hidden");$("chat-stop-voice").classList.remove("hidden");
    $("chat-send").disabled=true;$("chat-message-input").disabled=true;
    updateChatRecordingStatus();chatRecordingTimer=setInterval(updateChatRecordingStatus,1000);
  }catch(error){
    chatRecordingStream?.getTracks().forEach(track=>track.stop());chatRecordingStream=null;
    console.error("Could not start voice recording.",error);
    message("chat-message-status",error.name==="NotAllowedError"?"Microphone permission was denied. Allow microphone access in your browser and try again.":`Could not start voice recording: ${error.message}`,true);
    button.disabled=false;
  }
}
function stopChatVoiceRecording(){
  if(chatRecorder?.state==="recording"){
    chatRecordingDurationSeconds=Math.max(1,Math.min(CHAT_MAX_VOICE_SECONDS,Math.ceil((Date.now()-chatRecordingStartedAt)/1000)));
    chatRecorder.stop();
  }
  if(chatRecordingTimer){clearInterval(chatRecordingTimer);chatRecordingTimer=null}
}
let chatRecordingDurationSeconds=0;
function resetChatVoiceDraft(){
  if(chatRecordingTimer){clearInterval(chatRecordingTimer);chatRecordingTimer=null}
  if(chatRecordingUrl){URL.revokeObjectURL(chatRecordingUrl);chatRecordingUrl=null}
  chatRecordingBlob=null;chatRecordingChunks=[];chatRecordingDurationSeconds=0;chatRecordingStartedAt=0;
  $("chat-voice-preview").pause();$("chat-voice-preview").removeAttribute("src");$("chat-voice-preview").load();$("chat-voice-preview").classList.add("hidden");
  $("chat-record-voice").classList.remove("hidden");$("chat-record-voice").disabled=false;
  $("chat-stop-voice").classList.add("hidden");$("chat-send-voice").classList.add("hidden");$("chat-send-voice").disabled=false;
  $("chat-discard-voice").classList.add("hidden");$("chat-send").disabled=false;$("chat-message-input").disabled=false;
}
function discardChatVoiceRecording(){
  if(chatRecorder?.state==="recording"){chatRecordingCancelled=true;chatRecorder.stop()}
  chatRecordingStream?.getTracks().forEach(track=>track.stop());chatRecordingStream=null;
  resetChatVoiceDraft();message("chat-message-status","");
}
async function sendChatVoiceMessage(){
  if(!currentUser||currentProfileRole==="guest"||!chatRecordingBlob||!featureEnabled("group_chat"))return;
  const button=$("chat-send-voice"),blob=chatRecordingBlob;
  const mimeType=(blob.type||"audio/webm").split(";")[0].toLowerCase();
  const extensions={"audio/webm":"webm","audio/ogg":"ogg","audio/mp4":"mp4","audio/wav":"wav"};
  const extension=extensions[mimeType];
  if(!extension){message("chat-message-status",`Voice format ${mimeType} is not supported. Try another browser.`,true);return}
  const path=`${currentUser.id}/${Date.now()}-${Math.random().toString(36).slice(2,10)}.${extension}`;
  button.disabled=true;$("chat-discard-voice").disabled=true;message("chat-message-status","Uploading voice note…");
  let uploaded=false;
  try{
    const {error:uploadError}=await db.storage.from(CHAT_AUDIO_BUCKET).upload(path,blob,{contentType:mimeType,upsert:false});
    if(uploadError)throw uploadError;
    uploaded=true;
    const {error}=await db.from("group_chat_messages").insert({
      user_id:currentUser.id,message:"Voice message",audio_path:path,audio_mime_type:mimeType,audio_duration_seconds:chatRecordingDurationSeconds
    });
    if(error)throw error;
    resetChatVoiceDraft();message("chat-message-status","Voice note sent.");await loadGroupChatMessages();
  }catch(error){
    console.error("Could not send group voice note.",error);
    let detail=error.message;
    if(uploaded){
      const {error:cleanupError}=await db.storage.from(CHAT_AUDIO_BUCKET).remove([path]);
      if(cleanupError){console.error("Could not remove the unsent voice note.",cleanupError);detail+=` The uploaded file also needs cleanup: ${cleanupError.message}`}
    }
    message("chat-message-status","Could not send voice note: "+detail,true);
  }finally{button.disabled=false;$("chat-discard-voice").disabled=false}
}
async function playChatVoice(button){
  const path=button.dataset.chatPlayAudio;
  if(!path)return;
  button.disabled=true;message("chat-message-status","Loading voice note…");
  try{
    let cached=chatAudioUrlCache.get(path);
    if(!cached||cached.expiresAt<=Date.now()){
      const {data,error}=await db.storage.from(CHAT_AUDIO_BUCKET).createSignedUrl(path,60);
      if(error)throw error;
      cached={url:data.signedUrl,expiresAt:Date.now()+55000};chatAudioUrlCache.set(path,cached);
    }
    const audio=document.createElement("audio");audio.controls=true;audio.preload="none";audio.className="chat-voice-player";audio.src=cached.url;
    button.replaceWith(audio);message("chat-message-status","");
    try{await audio.play()}catch(error){console.info("Voice note is ready; press play to listen.",error)}
  }catch(error){
    console.error("Could not load group voice note.",error);
    button.disabled=false;message("chat-message-status","Could not load this voice note: "+error.message,true);
  }
}
function openGroupChat(){
  if(currentProfileRole==="guest"||!featureEnabled("group_chat"))return;
  $("group-chat-panel").classList.remove("hidden");$("chat-launch").setAttribute("aria-expanded","true");
  pushAppOverlayHistory("group-chat");
  void cleanExpiredChatAudio();void updateGroupChatPresence(false);
  void loadGroupChatMessages();void loadGroupChatPresence();$("chat-message-input").focus();
  if(chatRefreshTimer)clearInterval(chatRefreshTimer);
  chatRefreshTimer=setInterval(()=>{
    if(!$("group-chat-panel").classList.contains("hidden")){void loadGroupChatMessages();void loadGroupChatPresence()}
  },5000);
  if(chatHeartbeatTimer)clearInterval(chatHeartbeatTimer);
  chatHeartbeatTimer=setInterval(()=>void updateGroupChatPresence(!!$("chat-message-input").value.trim()),15000);
}
function closeGroupChat(historyBack=true){
  const panel=$("group-chat-panel"),wasOpen=panel&&!panel.classList.contains("hidden");if(panel)panel.classList.add("hidden");
  if($("chat-launch"))$("chat-launch").setAttribute("aria-expanded","false");
  if(chatRefreshTimer){clearInterval(chatRefreshTimer);chatRefreshTimer=null}
  if(chatHeartbeatTimer){clearInterval(chatHeartbeatTimer);chatHeartbeatTimer=null}
  if(chatTypingTimer){clearTimeout(chatTypingTimer);chatTypingTimer=null}
  if(wasOpen)void removeGroupChatPresence();
  groupChatPresence=[];$("chat-online-summary").textContent="Chat closed";$("chat-online-list").textContent="";$("chat-typing-indicator").textContent="";
  if(chatRecorder?.state==="recording"){chatRecordingCancelled=true;chatRecorder.stop()}
  chatRecordingStream?.getTracks().forEach(track=>track.stop());chatRecordingStream=null;
  resetChatVoiceDraft();
  if(wasOpen&&historyBack)closeAppOverlayHistory("group-chat");
}
async function loadFeatureSettings(){
  const userId=currentUser?.id;
  if(isOfflineMode()){
    const snapshot=await loadOfflineSnapshot("feature-settings",userId);
    const cached=snapshot?.value;
    if(cached&&cached.settings&&typeof cached.settings==="object"){
      FEATURE_OPTIONS.forEach(([key])=>featureSettings[key]=cached.settings[key]!==false);
      dailyQuestionFeatureAvailable=!!cached.dailyQuestionFeatureAvailable;
      showOfflineSnapshotAge(snapshot);
    }else{
      FEATURE_OPTIONS.forEach(([key])=>featureSettings[key]=true);
      featureSettings.daily_question=false;dailyQuestionFeatureAvailable=false;
    }
    renderAdminFeatureSettings();applyFeatureSettings();renderOnboardingChecklist();
    return !!cached;
  }
  const {data,error}=await db.from("feature_settings").select("key,enabled");
  if(error){
    if(isOfflineMode())return loadFeatureSettings();
    console.error("Could not load feature settings.",error);
    dailyQuestionFeatureAvailable=false;featureSettings.daily_question=false;
    if(isAdmin){
      renderAdminFeatureSettings();
      $("admin-feature-settings").querySelectorAll("[data-feature-switch]").forEach(toggle=>toggle.disabled=true);
      message("admin-feature-settings-message","Feature settings could not be loaded. Run the latest schema.sql: "+error.message,true);
    }
    applyFeatureSettings();renderOnboardingChecklist();return false;
  }
  FEATURE_OPTIONS.forEach(([key])=>featureSettings[key]=true);
  (data||[]).forEach(item=>{if(Object.prototype.hasOwnProperty.call(featureSettings,item.key))featureSettings[item.key]=!!item.enabled});
  dailyQuestionFeatureAvailable=(data||[]).some(item=>item.key==="daily_question");
  if(!dailyQuestionFeatureAvailable)featureSettings.daily_question=false;
  void saveOfflineSnapshot("feature-settings",{settings:featureSettings,dailyQuestionFeatureAvailable},userId)
    .catch(cacheError=>console.warn("Could not save feature settings for offline viewing.",cacheError));
  renderAdminFeatureSettings();applyFeatureSettings();renderOnboardingChecklist();
  if(isAdmin&&!dailyQuestionFeatureAvailable){
    const toggle=$("admin-feature-settings").querySelector('[data-feature-switch="daily_question"]');
    if(toggle)toggle.disabled=true;
    message("admin-feature-settings-message","Question of the Day toggle is unavailable. Apply migration 14 to enable it.",true);
  }
  if(currentUser&&!isOfflineMode()&&currentProfileRole!=="guest"&&featureEnabled("daily_question")){
    void loadDailyQuestion().catch(loadError=>{
      console.error("Could not initialize the Question of the Day.",loadError);
      message("daily-question-status",`Could not load today’s question: ${loadError.message}`,true);
    });
  }
  return true;
}
function renderAdminFeatureSettings(){
  const box=$("admin-feature-settings");if(!box)return;
  if(!isAdmin){box.textContent="";return}
  box.innerHTML=FEATURE_OPTIONS.map(([key,label])=>`<label class="feature-switch"><span><strong>${esc(label)}</strong><small>${key==="daily_question"&&!dailyQuestionFeatureAvailable?"Apply migration 14 to enable this setting.":key==="phone_class_notifications"?"Available only when users allow device notifications.":key==="group_chat"?"Chat history is automatically purged after 7 days.":"Controls this activity for signed-in students."}</small></span><input type="checkbox" data-feature-switch="${esc(key)}" ${featureEnabled(key)?"checked":""} ${key==="daily_question"&&!dailyQuestionFeatureAvailable?"disabled":""} aria-label="Enable ${esc(label)}"></label>`).join("");
}
function applyFeatureSettings(){
  document.querySelectorAll("[data-feature-nav]").forEach(button=>{
    const key=button.dataset.featureNav;
    button.classList.toggle("hidden",!featureEnabled(key));
  });
  const classesOn=featureEnabled("classes"),examsOn=featureEnabled("exams");
  document.querySelector('[data-page="classes"]').classList.toggle("hidden",!classesOn&&!examsOn);
  $("student-timetable-panel").classList.toggle("hidden",!classesOn);
  $("student-exam-panel").classList.toggle("hidden",!examsOn);
  $("class-tab-timetable").classList.toggle("hidden",!classesOn);
  $("class-tab-exams").classList.toggle("hidden",!examsOn);
  const activeClassTab=document.querySelector('[data-view-group="classes"][aria-selected="true"]');
  if(activeClassTab?.classList.contains("hidden"))activateWorkspaceTab("classes",classesOn?"timetable":"exams");
  $("progress-tab-group").classList.toggle("hidden",currentProfileRole==="guest"||!featureEnabled("leaderboards"));
  const activeProgressTab=document.querySelector('[data-view-group="progress"][aria-selected="true"]');
  if(activeProgressTab?.classList.contains("hidden"))activateWorkspaceTab("progress","overview");
  $("course-grid").classList.toggle("hidden",!featureEnabled("quizzes"));
  document.querySelector('[data-go="quizzes"]').classList.toggle("hidden",!featureEnabled("quizzes"));
  $("chat-launch").classList.toggle("hidden",!featureEnabled("group_chat"));
  renderProfileMetrics();
  $("home-leaderboard").classList.toggle("hidden",!featureEnabled("leaderboards")||userPreferences.homeSections.leaderboard===false);
  $("home-courses-section").classList.toggle("hidden",!featureEnabled("quizzes")||userPreferences.homeSections.courses===false);
  $("leaderboard-panel").classList.toggle("hidden",!featureEnabled("leaderboards"));
  $("score-entry-panel").classList.toggle("hidden",!featureEnabled("practice_scores"));
  $("notification-wrap").classList.toggle("hidden",!featureEnabled("announcements")&&!featureEnabled("schedule_reminders"));
  $("admin-notification-form").closest(".admin-section").classList.toggle("hidden",!featureEnabled("announcements"));
  $("class-notification-controls").classList.toggle("hidden",!featureEnabled("phone_class_notifications"));
  updateClassNotificationControls();
  updateAnnouncementPushControls();
  if(!featureEnabled("group_chat"))closeGroupChat();
  renderDailyQuestion();
  const activePage=document.querySelector(".page:not(.hidden)");
  if(activePage&&((activePage.id==="page-quizzes"&&!featureEnabled("quizzes"))||
    (activePage.id==="page-resources"&&!featureEnabled("resources"))||
    (activePage.id==="page-progress"&&currentProfileRole!=="guest"&&!featureEnabled("leaderboards")&&!featureEnabled("practice_scores"))||
    (activePage.id==="page-classes"&&!classesOn&&!examsOn)))showPage("home");
  renderOnboardingChecklist();
  renderNotifications();
}
async function loadNotifications(){
  if(!currentUser)return false;
  if(currentProfileRole==="guest"){
    notifications=[];calendarNotifications=[];renderNotifications();return false;
  }
  const [notificationResult,resetResult]=await Promise.all([
    db.from("notifications").select("id,title,body,created_at,expires_at")
      .gt("expires_at",new Date().toISOString()).order("created_at",{ascending:false}).limit(100),
    db.from("feature_settings").select("updated_at").eq("key","notifications_reset").maybeSingle()
  ]);
  const {data,error}=notificationResult;
  if(resetResult.error){
    console.error("Could not check the shared notification reset marker.",resetResult.error);
    if(isAdmin)message("admin-notification-reset-message","Run the latest schema.sql to enable clearing reminders for all users: "+resetResult.error.message,true);
  }else if(resetResult.data){
    applyNotificationResetMarker(resetResult.data.updated_at);
    if(isAdmin)message("admin-notification-reset-message","");
  }else if(isAdmin){
    message("admin-notification-reset-message","Run the latest schema.sql to enable clearing reminders for all users.",true);
  }
  if(error){
    console.error("Could not load notifications.",error);
    const detail=error.code==="PGRST205"
      ?"Notifications are not set up yet. Run the latest schema.sql in Supabase."
      :"Could not load announcements: "+error.message;
    $("notification-summary").textContent="Notifications could not be loaded.";
    $("notification-list").textContent=detail;
    if(isAdmin)$("admin-notification-list").textContent=detail;
    return false;
  }
  notifications=(data||[]).filter(item=>announcementIsCurrent(item));
  const activeIds=new Set(allNotifications().map(item=>String(item.id)));
  notificationReadIds=new Set([...notificationReadIds].filter(id=>activeIds.has(id)));
  saveNotificationReadIds();renderNotifications();return true;
}
function closeNavigation(historyBack=true){
  $("main-navigation").classList.remove("is-open");
  $("main-navigation").setAttribute("aria-hidden","true");
  $("nav-menu-toggle").setAttribute("aria-expanded","false");
  $("nav-menu-toggle").setAttribute("aria-label","Open menu");
  updateDrawerBackdrop();
  if(historyBack)closeAppOverlayHistory("navigation");
}
function updateDrawerBackdrop(){
  const open=$("main-navigation").classList.contains("is-open")||$("settings-drawer").classList.contains("is-open");
  $("drawer-backdrop").classList.toggle("is-open",open);
  document.body.classList.toggle("drawer-open",open);
}
function openNavigation(){
  closeSettings(false,false);closeNotificationPanel(false);
  $("main-navigation").classList.remove("hidden");
  $("main-navigation").classList.add("is-open");
  $("main-navigation").setAttribute("aria-hidden","false");
  $("nav-menu-toggle").setAttribute("aria-expanded","true");
  $("nav-menu-toggle").setAttribute("aria-label","Close menu");
  pushAppOverlayHistory("navigation");
  updateDrawerBackdrop();$("nav-menu-close").focus();
}
function closeSettings(resumeAutomaticPopups=false,historyBack=true){
  $("settings-drawer").classList.remove("is-open");
  $("settings-drawer").setAttribute("aria-hidden","true");
  $("settings-toggle").setAttribute("aria-expanded","false");
  $("settings-streak-mascot").value=userPreferences.streakMascot;
  updateStreakMascots(studyStreak.current,userPreferences.streakMascot);
  updateDrawerBackdrop();
  if(historyBack)closeAppOverlayHistory("settings");
  if(resumeAutomaticPopups)maybeOpenNextAutomaticPopup();
}
function openSettings(){
  if(currentProfileRole==="guest")return;
  closeNavigation(false);closeNotificationPanel(false);fillSettingsForm();
  $("settings-drawer").classList.add("is-open");
  $("settings-drawer").setAttribute("aria-hidden","false");
  $("settings-toggle").setAttribute("aria-expanded","true");
  pushAppOverlayHistory("settings");
  updateDrawerBackdrop();$("settings-close").focus();
}
function closeNotificationPanel(historyBack=true){
  const wasOpen=!$("notification-panel").classList.contains("hidden");
  $("notification-panel").classList.add("hidden");
  $("notification-panel").classList.remove("is-open");
  $("notification-toggle").setAttribute("aria-expanded","false");
  if(notificationRefreshTimer){clearInterval(notificationRefreshTimer);notificationRefreshTimer=null}
  if(wasOpen&&historyBack)closeAppOverlayHistory("notifications");
}
async function toggleNotificationPanel(){
  if(currentProfileRole==="guest")return;
  if(!$("notification-panel").classList.contains("hidden")){closeNotificationPanel();return}
  const panel=$("notification-panel");
  panel.style.setProperty("--notification-top",`${Math.round($("topbar").getBoundingClientRect().bottom+8)}px`);
  panel.classList.remove("hidden");
  requestAnimationFrame(()=>panel.classList.add("is-open"));
  $("notification-toggle").setAttribute("aria-expanded","true");
  pushAppOverlayHistory("notifications");
  const loaded=await loadNotifications();
  if(loaded&&!notificationRefreshTimer)notificationRefreshTimer=setInterval(()=>{
    if(!$("notification-panel").classList.contains("hidden"))loadNotifications();
  },60000);
}
function setAuthMode(m){authMode=m;$("show-login").classList.toggle("active",m==="login");$("show-signup").classList.toggle("active",m==="signup");$("name-label").classList.toggle("hidden",m!=="signup");$("full-name").required=m==="signup";$("auth-title").textContent=m==="login"?"Welcome back":"Create your account";$("auth-submit").textContent=m==="login"?"Log in":"Create account";message("auth-message","");}
$("show-login").onclick=()=>setAuthMode("login");$("show-signup").onclick=()=>setAuthMode("signup");
$("auth-form").addEventListener("submit",async e=>{
  e.preventDefault();if(!db){message("auth-message","Add your Supabase URL and anon key in app.js, then refresh.",true);return}
  const email=$("email").value.trim(),password=$("password").value,button=$("auth-submit"),label=authMode==="login"?"Log in":"Create account";
  if(authMode==="login")setAppLoading(true);
  button.disabled=true;button.setAttribute("aria-busy","true");button.innerHTML=`<span class="refresh-spinner" aria-hidden="true"></span>${authMode==="login"?"Signing in…":"Creating account…"}`;
  try{
    if(authMode==="signup"){
      const {data,error}=await db.auth.signUp({email,password,options:{data:{full_name:$("full-name").value.trim()}}});if(error)throw error;
      message("auth-message",data.session?"Account created.":"Account created. Check your email to confirm, then log in.");
    }else{const {error}=await db.auth.signInWithPassword({email,password});if(error)throw error}
  }catch(err){setAppLoading(false);message("auth-message",err.message,true)}finally{button.disabled=false;button.removeAttribute("aria-busy");button.textContent=label}
});
$("forgot-password").onclick=async()=>{
  if(!db){message("auth-message","Connect Supabase first.",true);return}
  const email=$("email").value.trim();if(!email){message("auth-message","Enter your email address first.",true);return}
  const {error}=await db.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});
  message("auth-message",error?error.message:"If this email belongs to an account, a password-reset link has been sent.",!!error);
};
$("logout-btn").onclick=async()=>{
  if(!db)return;
  if(currentProfileRole!=="guest"){
    await recordWebsiteUsage(true);
    await recordUserActivity("sign_out",document.querySelector(".page:not(.hidden)")?.id.replace(/^page-/,"")||null);
  }
  await db.auth.signOut();
};
document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.page)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.go)));
$("nav-menu-toggle").addEventListener("click",()=>{
  if($("main-navigation").classList.contains("is-open"))closeNavigation();else openNavigation();
});
$("nav-menu-close").addEventListener("click",closeNavigation);
$("settings-toggle").addEventListener("click",()=>{
  if($("settings-drawer").classList.contains("is-open"))closeSettings(true);else openSettings();
});
$("settings-close").addEventListener("click",()=>closeSettings(true));
$("drawer-backdrop").addEventListener("click",()=>{closeNavigation();closeSettings()});
$("streak-modal-close").addEventListener("click",closeStreakCelebration);
$("streak-modal-done").addEventListener("click",closeStreakCelebration);
$("notification-toggle").addEventListener("click",toggleNotificationPanel);
$("notification-list").addEventListener("click",event=>{
  const button=event.target.closest("[data-mark-notification]");if(!button)return;
  notificationReadIds.add(String(button.dataset.markNotification));saveNotificationReadIds();renderNotifications();
});
$("mark-all-read").addEventListener("click",()=>{
  allNotifications().forEach(item=>notificationReadIds.add(String(item.id)));saveNotificationReadIds();renderNotifications();
});
$("admin-notifications-refresh").addEventListener("click",loadNotifications);
$("admin-notification-list").addEventListener("click",async event=>{
  const button=event.target.closest("[data-delete-notification]");if(!button||!isAdmin)return;
  if(!confirm("Delete this announcement for everyone?"))return;
  button.disabled=true;
  const {error}=await db.from("notifications").delete().eq("id",button.dataset.deleteNotification);
  if(error){button.disabled=false;message("admin-notification-message",error.message,true);return}
  message("admin-notification-message","Announcement deleted.");await loadNotifications();
});
$("chat-launch").addEventListener("click",openGroupChat);
$("chat-close").addEventListener("click",closeGroupChat);
$("chat-message-form").addEventListener("submit",async event=>{
  event.preventDefault();if(!currentUser||currentProfileRole==="guest"||!featureEnabled("group_chat"))return;
  const text=$("chat-message-input").value.trim();if(!text)return;
  const button=$("chat-send");button.disabled=true;message("chat-message-status","Sending…");
  try{
    const {error}=await db.from("group_chat_messages").insert({user_id:currentUser.id,message:text});
    if(error)throw error;
    $("chat-message-input").value="";void updateGroupChatPresence(false);message("chat-message-status","");await loadGroupChatMessages();$("chat-message-input").focus();
  }catch(error){message("chat-message-status","Could not send message: "+error.message,true)}
  finally{button.disabled=false}
});
$("chat-message-input").addEventListener("input",()=>{
  if(chatTypingTimer)clearTimeout(chatTypingTimer);
  if(!$("group-chat-panel").classList.contains("hidden")&&$("chat-message-input").value.trim()){
    chatTypingTimer=setTimeout(()=>{
      if($("chat-message-input").value.trim()){
        void updateGroupChatPresence(true);
        chatTypingTimer=setTimeout(()=>void updateGroupChatPresence(false),2500);
      }
    },450);
  }else if(currentUser){
    void updateGroupChatPresence(false);
  }
});
$("chat-message-input").addEventListener("blur",()=>void updateGroupChatPresence(false));
$("chat-record-voice").addEventListener("click",()=>void startChatVoiceRecording());
$("chat-stop-voice").addEventListener("click",stopChatVoiceRecording);
$("chat-send-voice").addEventListener("click",()=>void sendChatVoiceMessage());
$("chat-discard-voice").addEventListener("click",discardChatVoiceRecording);
$("chat-message-list").addEventListener("click",event=>{
  const button=event.target.closest("[data-chat-play-audio]");
  if(button)void playChatVoice(button);
});
$("admin-feature-settings").addEventListener("change",async event=>{
  const toggle=event.target.closest("[data-feature-switch]");if(!toggle||!isAdmin)return;
  const key=toggle.dataset.featureSwitch,enabled=toggle.checked;
  toggle.disabled=true;message("admin-feature-settings-message","Saving feature setting…");
  try{
    const {error}=await db.from("feature_settings").update({enabled,updated_at:new Date().toISOString()}).eq("key",key);
    if(error)throw error;
    featureSettings[key]=enabled;applyFeatureSettings();
    if(key==="daily_question"){
      if(!enabled){
        dailyQuestion=null;dailyQuestionCacheKey="";dailyQuestionPopupPending=false;closeDailyQuestionPopup();renderDailyQuestion();
      }else{
        void loadDailyQuestion(true).catch(error=>{
          console.error("Could not load the Question of the Day after enabling it.",error);
          message("daily-question-status",`Could not load today’s question: ${error.message}`,true);
        });
      }
    }
    message("admin-feature-settings-message",`${FEATURE_OPTIONS.find(item=>item[0]===key)?.[1]||"Feature"} ${enabled?"enabled":"disabled"}.`);
  }catch(error){toggle.checked=!enabled;message("admin-feature-settings-message","Could not save setting: "+error.message,true)}
  finally{toggle.disabled=false}
});
$("enable-class-phone-notifications").addEventListener("click",toggleClassPhoneNotifications);
 $("enable-announcement-push").addEventListener("click",toggleAnnouncementPushNotifications);
 $("home-section-options").addEventListener("change",event=>{
  const toggle=event.target.closest("[data-home-section-toggle]");if(!toggle)return;
  const key=toggle.dataset.homeSectionToggle;
  userPreferences.homeSections={...userPreferences.homeSections,[key]:toggle.checked};
  applyHomeSectionPreferences();
  void savePersonalPreferences({homeSections:userPreferences.homeSections},"home-customization-status","Home page preferences synced to your account.");
});
$("focus-mode-open").addEventListener("click",openFocusMode);
$("focus-modal-close").addEventListener("click",closeFocusMode);
$("focus-modal").addEventListener("click",event=>{if(event.target.id==="focus-modal")closeFocusMode()});
$("focus-start").addEventListener("click",startFocusTimer);
$("focus-pause").addEventListener("click",pauseFocusTimer);
$("focus-reset").addEventListener("click",resetFocusTimer);
$("focus-break").addEventListener("click",startFocusBreak);
$("focus-floating-start").addEventListener("click",startFocusTimer);
$("focus-floating-pause").addEventListener("click",pauseFocusTimer);
$("focus-floating-reset").addEventListener("click",resetFocusTimer);
$("focus-floating-exit").addEventListener("click",()=>$("focus-floating-bar").classList.remove("is-active"));
$("restore-streak-gems").addEventListener("click",async()=>{
  const button=$("restore-streak-gems");
  if(!currentUser||currentProfileRole==="guest"||button.disabled)return;
  button.disabled=true;button.textContent="Restoring…";
  try{
    const {error}=await db.rpc("restore_streak",{p_cost:500,p_time_zone:userPreferences.timeZone});
    if(error)throw error;
    message("streak-modal-status","Streak restored.");
    button.classList.add("hidden");
    await Promise.all([loadStudyStreak(),loadGemsProfile()]);
  }catch(error){
    message("streak-modal-status",`Could not restore your streak: ${error.message}`,true);
  }finally{
    button.disabled=false;button.textContent="Restore streak with 500 gems";
  }
});
$("streak-sound-test").addEventListener("click",()=>{void playStreakSound()});
$("streak-sound-save").addEventListener("click",async()=>{
  if(!isAdmin)return;
  const file=$("streak-sound-file").files?.[0];
  if(!file){message("streak-sound-status","Choose an MP3 or WAV file.",true);return}
  if(!/\.(mp3|wav)$/i.test(file.name)){message("streak-sound-status","Only MP3 and WAV files are supported.",true);return}
  const path=`streak/${Date.now()}-${file.name.replace(/[^a-z0-9_.-]/gi,"_")}`;
  const {error:uploadError}=await db.storage.from("app-assets").upload(path,file,{upsert:true,contentType:file.type||undefined});
  if(uploadError){message("streak-sound-status",uploadError.message,true);return}
  const {data}=db.storage.from("app-assets").getPublicUrl(path);
  const {error}=await db.from("app_settings").upsert({key:"streak_sound_url",value:data.publicUrl,updated_at:new Date().toISOString()},{onConflict:"key"});
  if(error){message("streak-sound-status",error.message,true);return}
  setStreakSoundAudio(data.publicUrl);
  message("streak-sound-status","Streak sound saved and active.");
});
function configureAchievementRequirementFields(){
  const type=$("achievement-requirement-type").value;
  const podium=type==="quiz_podium"||type==="course_podium";
  const weekly=type==="weekly_top_scorer";
  const scopeField=$("achievement-requirement-scope-field");
  const scopeInput=$("achievement-requirement-scope");
  const valueInput=$("achievement-requirement-value");
  scopeField.classList.toggle("hidden",!podium);
  scopeInput.required=podium;
  scopeInput.placeholder=type==="quiz_podium"?"Exact verified quiz title":"Exact course name";
  $("achievement-requirement-scope-help").textContent=type==="quiz_podium"
    ?"Use the verified result's quiz title; podium rank uses each student's best verified percentage."
    :"Use a course name from the course leaderboard; podium rank uses each student's average verified percentage.";
  $("achievement-requirement-value-field").classList.toggle("hidden",weekly);
  $("achievement-requirement-value-help").textContent=podium
    ?"Set the place to 1, 2 or 3. Tied students share a place."
    :type==="average_threshold"||type==="score_threshold"
    ?"Set a percentage from 0 to 100."
    :"Set the required count.";
  valueInput.disabled=weekly;
  valueInput.min=podium?"1":"0";
  valueInput.max=podium?"3":type==="average_threshold"||type==="score_threshold"?"100":"";
  valueInput.value=weekly?"1":valueInput.value;
}
$("achievement-requirement-type").addEventListener("change",configureAchievementRequirementFields);
configureAchievementRequirementFields();
$("achievement-form").addEventListener("submit",async event=>{
  event.preventDefault();
  if(!isAdmin)return;
  const id=$("achievement-id").value;
  const requirementType=$("achievement-requirement-type").value;
  const {error}=await db.rpc("admin_save_achievement",{
    p_achievement_id:id||null,
    p_title:$("achievement-title").value.trim(),
    p_description:$("achievement-description").value.trim(),
    p_icon:$("achievement-icon").value.trim()||"🏅",
    p_gem_reward:Number($("achievement-gems").value)||0,
    p_difficulty:$("achievement-difficulty").value,
    p_requirement_type:requirementType,
    p_requirement_value:requirementType==="weekly_top_scorer"?1:Number($("achievement-requirement-value").value)||0,
    p_requirement_scope:["quiz_podium","course_podium"].includes(requirementType)?$("achievement-requirement-scope").value.trim():null
  });
  const result={error};
  message("achievement-admin-status",result.error?result.error.message:(id?"Achievement updated.":"Achievement saved."),!!result.error);
  if(!result.error){event.target.reset();$("achievement-id").value="";configureAchievementRequirementFields();await loadAchievementAdmin()}
});
function achievementRequirementSummary(item){
  const value=Number(item.requirement_value)||0,scope=esc(item.requirement_scope||"");
  if(item.requirement_type==="quizzes_completed")return `${value} quiz attempts`;
  if(item.requirement_type==="streak_days")return `${value}-day study streak`;
  if(item.requirement_type==="score_threshold")return `single score ≥ ${value}%`;
  if(item.requirement_type==="courses_completed")return `${value} courses`;
  if(item.requirement_type==="average_threshold")return `average score ≥ ${value}%`;
  if(item.requirement_type==="weekly_top_scorer")return "weekly leaderboard #1 by average";
  if(item.requirement_type==="quiz_podium")return `#${value} on quiz “${scope}”`;
  if(item.requirement_type==="course_podium")return `#${value} in “${scope}”`;
  if(item.requirement_type==="study_sessions")return `${value} completed focus sessions`;
  if(item.requirement_type==="flashcards_reviewed")return `${value} flashcards reviewed`;
  if(item.requirement_type==="xp_threshold")return `${value} total XP earned`;
  return `${esc(item.requirement_type)} ${value}`;
}
async function loadAchievementAdmin(){
  if(!isAdmin||!$("achievement-admin-list"))return;
  const {data,error}=await db.from("achievements").select("*").order("gem_reward");
  if(error){message("achievement-admin-status",error.message,true);return}
  $("achievement-admin-list").innerHTML=(data||[]).map(item=>`<article class="achievement earned"><strong>${esc(item.icon)} ${esc(item.title)}</strong><p>${esc(item.description)}</p><div class="achievement-meta"><span class="achievement-pill">${esc(item.difficulty||"Medium")}</span><span class="achievement-pill">${item.gem_reward} Gems + ${item.gem_reward} XP</span></div><span>${achievementRequirementSummary(item)}</span><div class="button-row"><button class="button button-outline" type="button" data-edit-achievement="${esc(item.id)}">Edit</button><button class="button button-danger" type="button" data-delete-achievement="${esc(item.id)}" ${item.is_default?"disabled":""}>Delete</button></div></article>`).join("")||'<p class="muted">No achievements.</p>';
}
document.querySelectorAll("[data-achievement-tab]").forEach(button=>button.addEventListener("click",()=>{
  const tab=button.dataset.achievementTab;
  document.querySelectorAll("[data-achievement-tab]").forEach(item=>{
    const active=item===button;
    item.classList.toggle("active",active);item.setAttribute("aria-selected",String(active));
  });
  document.querySelectorAll(".achievement-panel").forEach(panel=>{
    const active=panel.id===`achievement-${tab}-panel`;
    panel.hidden=!active;panel.classList.toggle("hidden",!active);
    if(active)animateTabPanel(panel);
  });
  if(tab==="daily")void renderDailyAchievements();
}));
$("achievement-completed-list").addEventListener("click",async event=>{
  const button=event.target.closest("[data-claim-achievement]");
  if(!button||!currentUser||button.disabled)return;
  button.disabled=true;
  const card=button.closest(".achievement");
  const {data,error}=await db.rpc("claim_achievement",{p_achievement_id:button.dataset.claimAchievement});
  if(error){message("achievement-status",error.message,true);button.disabled=false;return}
  playAchievementRewardSound();
  animateAchievementReward(card);
  const claimResult=data&&typeof data==="object"&&!Array.isArray(data)&&Number.isFinite(Number(data.gems))?data:null;
  syncGemBalance(claimResult?claimResult.gems:data,currentProfileGems);
  if(claimResult){
    currentProfileXp=Number(claimResult.xp)||0;
    currentProfileLevel=Number(claimResult.level)||currentProfileLevel;
    renderProfileProgression();
  }
  const claimedStatus=document.createElement("span");
  claimedStatus.className="status-pill status-published";
  claimedStatus.textContent="Reward claimed";
  button.replaceWith(claimedStatus);
  message("achievement-status",claimResult
    ?`Achievement claimed: +${Number(claimResult.gems_awarded)||0} Gems and +${Number(claimResult.xp_awarded)||0} XP. You are Level ${currentProfileLevel} · ${levelTitleFor(currentProfileLevel)}.`
    :"Achievement Gems claimed. Apply the XP progression migration to enable XP rewards.");
});
$("achievement-admin-list").addEventListener("click",async event=>{
  const edit=event.target.closest("[data-edit-achievement]");
  const del=event.target.closest("[data-delete-achievement]");
  if(edit){
    const {data,error}=await db.from("achievements").select("*").eq("id",edit.dataset.editAchievement).single();
    if(error){message("achievement-admin-status",error.message,true);return}
    $("achievement-id").value=data.id;$("achievement-title").value=data.title;$("achievement-description").value=data.description;
    $("achievement-icon").value=data.icon;$("achievement-gems").value=data.gem_reward;
    $("achievement-difficulty").value=data.difficulty||"Medium";
    $("achievement-requirement-type").value=data.requirement_type;$("achievement-requirement-value").value=data.requirement_value;
    $("achievement-requirement-scope").value=data.requirement_scope||"";configureAchievementRequirementFields();
    $("achievement-form").scrollIntoView({behavior:"smooth"});
  }else if(del){
    if(!confirm("Delete this achievement?"))return;
    const {error}=await db.rpc("admin_delete_achievement",{p_achievement_id:del.dataset.deleteAchievement});
    if(error){message("achievement-admin-status",error.message,true);return}
    await loadAchievementAdmin();
  }
});
function saveFocusDurationFromInputs(){
  const result=parseDurationParts($("focus-duration-hours"),$("focus-duration-minutes"),180);
  if(result.error||result.minutes===null){
    message("focus-save-status",result.error||"Choose a focus duration from 1 to 3 hours.",true);return;
  }
  const duration=result.minutes;
  setDurationParts(duration,$("focus-duration-hours"),$("focus-duration-minutes"));
  userPreferences.focusDurationMinutes=duration;
  if(!focusTimerInterval&&focusTimerPhase==="focus"&&!focusSessionStarted){
    focusRemainingSeconds=duration*60;renderFocusTimer();
  }
  void savePersonalPreferences({focusDurationMinutes:duration},"focus-save-status","Your focus duration synced to your account.");
}
["focus-duration-hours","focus-duration-minutes"].forEach(id=>$(id).addEventListener("change",saveFocusDurationFromInputs));
document.querySelectorAll("[data-focus-preset]").forEach(button=>button.addEventListener("click",()=>{
  if(button.disabled)return;
  setDurationParts(Number(button.dataset.focusPreset),$("focus-duration-hours"),$("focus-duration-minutes"));
  saveFocusDurationFromInputs();
}));
$("seasonal-theme-form").addEventListener("submit",async event=>{
  event.preventDefault();
  if(!isAdmin)return;
  const themeId=$("seasonal-theme-id").value,startText=$("seasonal-theme-start").value,endText=$("seasonal-theme-end").value;
  const start=new Date(startText),end=new Date(endText);
  if(!shopItem(themeId)||shopItem(themeId).category!=="themes"||!Number.isFinite(start.getTime())||!Number.isFinite(end.getTime())||end<=start){
    message("seasonal-theme-status","Choose a valid theme and an end time after the start time.",true);return;
  }
  const submit=event.submitter;
  if(submit)submit.disabled=true;
  try{
    await saveSeasonalThemeSetting({theme_id:themeId,starts_at:start.toISOString(),ends_at:end.toISOString()});
    message("seasonal-theme-status","Global seasonal theme saved. It will switch on for everyone during the selected window.");
  }catch(error){message("seasonal-theme-status",`Could not save global seasonal theme: ${error.message}`,true)}
  finally{if(submit)submit.disabled=false}
});
$("seasonal-calendar-form").addEventListener("input",()=>{seasonalCalendarFormDirty=true});
$("seasonal-calendar-form").addEventListener("change",()=>{seasonalCalendarFormDirty=true});
$("seasonal-calendar-form").addEventListener("submit",async event=>{
  event.preventDefault();
  if(!isAdmin)return;
  const result=readSeasonalCalendarForm();
  if(result.error){message("seasonal-calendar-status",result.error,true);return}
  const submit=event.submitter;if(submit)submit.disabled=true;
  try{
    await saveSeasonalCalendarSetting(result.setting);
    seasonalCalendarFormDirty=false;
    renderSeasonalCalendarAdmin();
    message("seasonal-calendar-status","Recurring celebrations saved. Themes will activate on each member’s local celebration date.");
  }catch(error){message("seasonal-calendar-status",`Could not save recurring celebrations: ${error.message}`,true)}
  finally{if(submit)submit.disabled=false}
});
$("seasonal-custom-add").addEventListener("click",()=>{
  const name=$("seasonal-custom-name").value.trim();
  const month=Number($("seasonal-custom-month").value),day=Number($("seasonal-custom-day").value),themeId=$("seasonal-custom-theme").value;
  if(!name||name.length>60||!Number.isInteger(month)||!Number.isInteger(day)||day<1||day>daysInMonth(2000,month)||shopItem(themeId)?.category!=="themes"){
    message("seasonal-calendar-status","Enter a name, valid annual month/day, and celebration theme.",true);return;
  }
  const id=`custom-${createSeasonalEventId()}`;
  $("seasonal-custom-events").insertAdjacentHTML("beforeend",seasonalCustomEventRow({id,name,month,day,theme_id:themeId,enabled:true}));
  $("seasonal-custom-name").value="";$("seasonal-custom-month").value="";$("seasonal-custom-day").value="";
  seasonalCalendarFormDirty=true;message("seasonal-calendar-status","");
});
$("seasonal-custom-events").addEventListener("click",event=>{
  const remove=event.target.closest("[data-remove-seasonal-event]");
  if(!remove)return;
  remove.closest("[data-seasonal-event-row]")?.remove();seasonalCalendarFormDirty=true;
});
$("seasonal-theme-end-now").addEventListener("click",async()=>{
  if(!isAdmin)return;
  const button=$("seasonal-theme-end-now");button.disabled=true;
  try{
    await saveSeasonalThemeSetting(null);
    seasonalCelebrationPending=false;
    closeSeasonalThemeCelebration();
    message("seasonal-theme-status","The one-time override ended. Any recurring holiday or personal birthday celebration remains active.");
  }catch(error){message("seasonal-theme-status",`Could not end the global theme: ${error.message}`,true)}
  finally{button.disabled=false}
});
$("seasonal-theme-close").addEventListener("click",closeSeasonalThemeCelebration);
$("seasonal-theme-done").addEventListener("click",closeSeasonalThemeCelebration);
document.addEventListener("click",event=>{
  if(!event.target.closest(".notification-wrap"))closeNotificationPanel();
  if(!event.target.closest("#main-navigation")&&!event.target.closest("#nav-menu-toggle"))closeNavigation();
  if(!event.target.closest("#settings-drawer")&&!event.target.closest("#settings-toggle"))closeSettings();
  const publicProfile=event.target.closest("[data-public-profile]");
  if(publicProfile)void openPublicProfile(publicProfile.dataset.publicProfile,Number(publicProfile.dataset.publicRank)||null);
  const openQuiz=event.target.closest("[data-open-quiz]");
  if(openQuiz){
    event.preventDefault();
    if(isOfflineMode()){setOfflineStatus("Google Forms quizzes need an internet connection.");return}
    void openQuizForm(openQuiz.dataset.openQuiz,openQuiz);
  }
  const recentLink=event.target.closest("[data-recent-kind][data-recent-id]");
  if(recentLink)recordRecentItem(recentLink.dataset.recentKind,recentLink.dataset.recentId);
},true);
document.addEventListener("keydown",event=>{
  if(event.key==="Escape"){closeNavigation();closeSettings();closeNotificationPanel();closeGroupChat();closeStreakCelebration();closeFocusMode();closeSeasonalThemeCelebration();closePublicProfile()}
});
function renderFocusTimer(){
  const total=Math.max(0,focusRemainingSeconds),minutes=Math.floor(total/60),seconds=total%60;
  $("focus-timer-display").textContent=`${String(minutes).padStart(2,"0")}:${String(seconds).padStart(2,"0")}`;
  if($("focus-floating-time"))$("focus-floating-time").textContent=`${String(minutes).padStart(2,"0")}:${String(seconds).padStart(2,"0")}`;
  $("focus-phase-label").textContent=focusTimerInterval
    ?focusTimerPhase==="break"?"Break in progress":"Focus session in progress"
    :total===0?focusTimerPhase==="break"?"Break complete. Ready to focus?":"Focus session complete. Well done."
    :focusTimerPhase==="break"?"Ready for a short break":"Ready for a focus session";
  $("focus-start").disabled=!!focusTimerInterval||focusTimerStarting;
  $("focus-pause").disabled=!focusTimerInterval;
  $("focus-reset").disabled=focusTimerStarting;
  $("focus-break").disabled=focusTimerStarting;
  const durationLocked=!!focusTimerInterval||(focusTimerPhase==="break"&&total>0);
  $("focus-duration-hours").disabled=durationLocked;
  $("focus-duration-minutes").disabled=durationLocked;
  const configuredDuration=parseDurationParts($("focus-duration-hours"),$("focus-duration-minutes"),180);
  document.querySelectorAll("[data-focus-preset]").forEach(button=>{
    const active=configuredDuration.minutes===Number(button.dataset.focusPreset);
    button.disabled=durationLocked;
    button.setAttribute("aria-pressed",String(active));
    button.classList.toggle("is-active",active);
  });
}
function playFocusTimerChime(){
  if(currentProfileGemSettings.equipped_items?.chime!=="pomodoro-chimes")return;
  try{
    const AudioContextClass=window.AudioContext||window.webkitAudioContext;
    if(!AudioContextClass)throw new Error("Audio playback is not supported in this browser.");
    const context=new AudioContextClass(),notes=[659.25,783.99,987.77],start=context.currentTime;
    notes.forEach((frequency,index)=>{
      const time=start+index*.2,oscillator=context.createOscillator(),gain=context.createGain();
      oscillator.type="sine";oscillator.frequency.setValueAtTime(frequency,time);
      gain.gain.setValueAtTime(.0001,time);gain.gain.exponentialRampToValueAtTime(.12,time+.025);
      gain.gain.exponentialRampToValueAtTime(.0001,time+.34);
      oscillator.connect(gain);gain.connect(context.destination);oscillator.start(time);oscillator.stop(time+.35);
    });
    window.setTimeout(()=>{void context.close()},1200);
  }catch(error){console.warn("Could not play the equipped focus timer chime.",error)}
}
function openFocusMode(){
  if(currentProfileRole==="guest")return;
  if(!focusSessionStarted&&!focusTimerInterval&&focusTimerPhase==="focus")focusRemainingSeconds=userPreferences.focusDurationMinutes*60;
  renderFocusTimer();
  $("focus-modal").classList.add("is-open");$("focus-modal").setAttribute("aria-hidden","false");
  pushAppOverlayHistory("focus");
  if($("focus-floating-bar"))$("focus-floating-bar").classList.toggle("is-active",!!focusTimerInterval||focusSessionStarted);
  $("focus-start").focus();
}
function closeFocusMode(){
  const modal=$("focus-modal");if(!modal?.classList.contains("is-open"))return;
  modal.classList.remove("is-open");modal.setAttribute("aria-hidden","true");
  closeAppOverlayHistory("focus");
  if($("focus-floating-bar"))$("focus-floating-bar").classList.toggle("is-active",!!focusTimerInterval||focusSessionStarted||focusTimerStarting);
  $("focus-mode-open").focus({preventScroll:true});
  maybeOpenNextAutomaticPopup();
}
function activateAnatomyExplorer(){
  void import("./anatomy-explorer.js").then(module=>module.activate()).catch(error=>{
    console.error("Could not load the anatomy explorer.",error);
    const status=$("anatomy-load-status");
    if(status)status.textContent=`The anatomy explorer could not be loaded: ${error.message}`;
  });
}
function activateAnatomyAdminStudio(){
  void import("./anatomy-explorer.js").then(module=>module.activateAdminStudio()).catch(error=>{
    console.error("Could not load the Anatomy Admin Studio.",error);
    const status=$("anatomy-admin-message");
    if(status)status.textContent=`The Anatomy Admin Studio could not be loaded: ${error.message}`;
  });
}
async function startFocusTimer(){
  if(currentProfileRole==="guest"||focusTimerInterval||focusTimerStarting)return;
  const configuredDuration=parseDurationParts($("focus-duration-hours"),$("focus-duration-minutes"),180);
  if(configuredDuration.error||configuredDuration.minutes===null){
    message("focus-save-status",configuredDuration.error||"Choose a focus duration from 1 to 3 hours.",true);return;
  }
  if(focusRemainingSeconds<=0){
    focusTimerPhase="focus";focusRemainingSeconds=configuredDuration.minutes*60;
  }
  if(!Number.isFinite(focusRemainingSeconds)||focusRemainingSeconds<1){
    message("focus-save-status","Choose a valid focus duration before starting.",true);return;
  }
  const isFocusPhase=focusTimerPhase==="focus";
  if(isFocusPhase&&!activeFocusSessionId&&!isOfflineMode()){
    const requestGeneration=++focusSessionRequestGeneration;
    focusTimerStarting=true;renderFocusTimer();
    try{
      const {data,error}=await db.rpc("start_focus_session",{p_duration_seconds:Math.ceil(focusRemainingSeconds)});
      if(requestGeneration!==focusSessionRequestGeneration){
        if(!error&&typeof data==="string"&&data)await cancelFocusSession(data);
        return;
      }
      if(isFocusPhase&&!activeFocusSessionId&&isOfflineMode())
        message("focus-save-status","Focus timer is running offline. Its study time will sync when you reconnect.");
      if(error)message("focus-save-status",`Focus timer is running, but achievement tracking could not start: ${error.message}`,true);
      else if(typeof data==="string"&&data)activeFocusSessionId=data;
      else message("focus-save-status","Focus timer is running, but the server did not confirm achievement tracking.",true);
    }catch(error){
      if(requestGeneration!==focusSessionRequestGeneration)return;
      message("focus-save-status",`Focus timer is running, but achievement tracking could not start: ${error.message}`,true);
    }finally{
      if(requestGeneration===focusSessionRequestGeneration){focusTimerStarting=false;renderFocusTimer()}
    }
  }
  focusSessionStarted=focusTimerPhase==="focus";focusEndsAt=Date.now()+focusRemainingSeconds*1000;
  if($("focus-floating-bar"))$("focus-floating-bar").classList.add("is-active");
  focusTimerInterval=setInterval(()=>{
    focusRemainingSeconds=Math.max(0,Math.ceil((focusEndsAt-Date.now())/1000));
    if(focusRemainingSeconds===0){
      const completedFocus=focusSessionStarted&&focusTimerPhase==="focus";
      const completedSessionId=completedFocus?activeFocusSessionId:null;
      activeFocusSessionId=null;
      clearInterval(focusTimerInterval);focusTimerInterval=null;focusSessionStarted=false;
      if(completedFocus&&completedSessionId)void completeFocusSession(completedSessionId);
      else if(completedFocus&&!isOfflineMode())message("focus-save-status","Focus timer completed, but achievement tracking was not available for this session.",true);
      else if(completedFocus)message("focus-save-status","Focus session completed offline. Its study time will sync when you reconnect.");
      playFocusTimerChime();
    }
    renderFocusTimer();
  },250);
  renderFocusTimer();
}
function pauseFocusTimer(){
  if(!focusTimerInterval)return;
  focusRemainingSeconds=Math.max(0,Math.ceil((focusEndsAt-Date.now())/1000));
  clearInterval(focusTimerInterval);focusTimerInterval=null;renderFocusTimer();
}
function resetFocusTimer(){
  if(focusTimerStarting){focusSessionRequestGeneration++;focusTimerStarting=false}
  if(activeFocusSessionId){
    const sessionId=activeFocusSessionId;activeFocusSessionId=null;
    void cancelFocusSession(sessionId);
  }
  pauseFocusTimer();focusTimerPhase="focus";focusSessionStarted=false;
  const configuredDuration=parseDurationParts($("focus-duration-hours"),$("focus-duration-minutes"),180);
  if(configuredDuration.minutes===null||configuredDuration.error){
    setDurationParts(userPreferences.focusDurationMinutes,$("focus-duration-hours"),$("focus-duration-minutes"));
    focusRemainingSeconds=userPreferences.focusDurationMinutes*60;
  }else focusRemainingSeconds=configuredDuration.minutes*60;
  renderFocusTimer();
}
function startFocusBreak(){
  if(currentProfileRole==="guest")return;
  if(focusTimerStarting){focusSessionRequestGeneration++;focusTimerStarting=false}
  if(activeFocusSessionId){
    const sessionId=activeFocusSessionId;activeFocusSessionId=null;
    void cancelFocusSession(sessionId);
  }
  pauseFocusTimer();focusTimerPhase="break";focusSessionStarted=false;focusRemainingSeconds=5*60;
  void startFocusTimer();
}
function showPage(page,skipDataLoad=false){
  if(page==="admin"&&!isAdmin){showPage("home");return}
  if(currentProfileRole==="guest"&&!["home","quizzes","progress","profile"].includes(page)){showPage("home");return}
  if(page==="study-tools"&&!["member","admin"].includes(currentProfileRole)){showPage("home");return}
  if((page==="quizzes"&&!featureEnabled("quizzes"))||(page==="resources"&&!featureEnabled("resources"))||
    (page==="classes"&&!featureEnabled("classes")&&!featureEnabled("exams"))||
    (page==="progress"&&currentProfileRole!=="guest"&&!featureEnabled("leaderboards")&&!featureEnabled("practice_scores"))){showPage("home");return}
  prepareAppHistoryForPageChange(page);
  recordAppPageHistory(page);
  if(page!=="home")closeGroupChat(false);
  closeNavigation(false);closeSettings(false,false);closeNotificationPanel(false);
  if(page!=="study-tools")window.anatomyExplorerDeactivate?.();
  if(page==="achievements"){
    const workspace=$("achievement-workspace");
    const loading=$("achievement-loading");
    workspace.classList.add("is-loading");workspace.setAttribute("aria-busy","true");
    if(loading.hidden){
      achievementLoadingStartedAt=performance.now();
      loading.hidden=false;loading.classList.remove("hidden","is-hiding");
    }
  }
  document.querySelectorAll(".page").forEach(p=>p.classList.add("hidden"));
  const targetPage=$("page-"+page);targetPage.classList.remove("hidden");targetPage.classList.remove("page-entering");void targetPage.offsetWidth;targetPage.classList.add("page-entering");
  if(page==="study-tools"&&document.querySelector('[data-planner-tab="anatomy"].active'))activateAnatomyExplorer();
  if(page==="admin"&&activeAdminTab==="anatomy-admin-studio")activateAnatomyAdminStudio();
  if(currentUser&&["quizzes","study-tools","resources","progress"].includes(page))completeOnboardingStep(page==="study-tools"?"studyTools":page);
  if(page==="progress"){
    const guest=currentProfileRole==="guest";
    $("progress-intro").textContent=guest
      ?"Review your personal quiz results and performance history."
      :"Review your personal results and compare verified group performance.";
    $("progress-notice").textContent=guest
      ?"Guest quiz results are private and are never included in official group rankings."
      :"Scores you enter manually are marked unverified and remain in your private record. Official leaderboards use verified Google Forms scores only.";
  }
  if(currentProfileRole!=="guest")void recordUserActivity("page_view",page);
  saveLastPage(page);
  document.querySelectorAll(".nav-link").forEach(n=>{
    const active=n.dataset.page===page;n.classList.toggle("active",active);
    if(active)n.setAttribute("aria-current","page");else n.removeAttribute("aria-current");
  });
  if(page==="progress"){if(!skipDataLoad){if(currentProfileRole!=="guest")void syncActivityResetMarker();loadAttempts()}if(currentProfileRole!=="guest"&&featureEnabled("leaderboards"))renderLeaderboard()}
  if(page==="achievements")void renderAchievements();
  if(page==="classes")void loadDailyQuestion().catch(error=>{
    console.error("Could not load the Question of the Day.",error);
    message("daily-question-status",`Could not load today’s question: ${error.message}`,true);
  });
  if(page==="home")renderExamStudyPlan();
  if(page==="home"&&currentProfileRole!=="guest"&&featureEnabled("leaderboards")&&!skipDataLoad)renderHomeLeaderboard();
  if(page==="resources"){
    if(!skipDataLoad)renderResources();
    if(activeResourceTab==="textbook")void loadDriveFiles();
  }
  if(page==="study-tools"&&!skipDataLoad)void loadStudySchedules();
  if(!skipDataLoad){
    if(page==="classes")loadClassAndExamData();
    if(page==="quizzes")renderQuizzes();if(page==="profile")loadProfile();if(page==="admin")loadAdmin();
  }
}
function signedOut(){
  window.MetrosGuideTour?.close();
  clearAppHistoryState();
  setAppLoading(false);
  if(seasonalThemeRefreshTimer){clearInterval(seasonalThemeRefreshTimer);seasonalThemeRefreshTimer=null}
  seasonalThemeSetting=null;seasonalThemeSettingReady=false;seasonalCelebrationPending=false;
  seasonalCalendarSetting=null;birthdayPreference=null;birthdaySettingAvailable=true;seasonalCalendarFormDirty=false;seasonalPopupOpeningKey="";seasonalCelebrationShownKey="";seasonalCelebrationClaimedKey="";
  streakCelebrationPending=false;streakCelebrationPendingReset=false;dailyQuestionPopupClaimKey="";dailyQuestionPopupClaimedKey="";dailyQuestionPopupManualKey="";
  if(boosterRefreshTimer){clearInterval(boosterRefreshTimer);boosterRefreshTimer=null}
  userBoosterStatus={};boosterStatusLoaded=false;boosterStatusUserId=null;hintableQuizzes=[];revealedQuizHint=null;pendingBoosterActions.clear();
  leaderboardHtmlCache.clear();leaderboardRenderGeneration++;
  if(dailyAchievementTimer){clearInterval(dailyAchievementTimer);dailyAchievementTimer=null}
  if(focusTimerStarting){focusSessionRequestGeneration++;focusTimerStarting=false}
  if(activeFocusSessionId){const sessionId=activeFocusSessionId;activeFocusSessionId=null;void cancelFocusSession(sessionId)}
  if(focusTimerInterval){clearInterval(focusTimerInterval);focusTimerInterval=null}
  focusSessionStarted=false;focusTimerPhase="focus";focusRemainingSeconds=0;
  if(sessionExpiryTimer){clearTimeout(sessionExpiryTimer);sessionExpiryTimer=null}
  if(liveNoticeTimer){clearInterval(liveNoticeTimer);liveNoticeTimer=null}
  if(usageTimer){recordWebsiteUsage(true);clearInterval(usageTimer);usageTimer=null}
  activityPendingSeconds=0;activityLoggingUnavailable=false;
  adminUserRows=[];adminUserPage=1;adminUsersHaveMore=false;
  $("admin-user-list").textContent="User accounts have not been loaded yet.";
  $("admin-user-count").textContent="";$("admin-user-message").textContent="";
  $("admin-user-activity").classList.add("hidden");$("admin-user-activity-content").textContent="";
  if(currentUser)clearSessionStartedAt(currentUser.id);
  queuedLiveNotices=[];streakCheckPending=false;dailyQuestionPopupPending=false;dailyQuestionFeatureAvailable=false;studyTasks=[];studyTasksAvailable=true;adminDailyQuestions=[];adminDailyQuestionBank=[];dailyQuestion=null;dailyQuestionCacheKey="";dailyQuestionLoadingKey="";dailyQuestionRequestId++;message("daily-question-status","");closeDailyQuestionPopup();renderDailyQuestion();studySchedules=[];flashcardDecks=[];flashcardCards=[];activeFlashcardDeckId=null;activeFlashcardDeckTitle="";flashcardIndex=0;$("study-schedule-grid").innerHTML="";$("flashcard-deck-list").innerHTML="";$("flashcard-study-studio").innerHTML="";$("flashcard-create-panel").classList.add("hidden");$("flashcard-create-panel").hidden=true;$("study-schedule-form").reset();resetFlashcardDeckEditor();resetFlashcardCardEditor();renderStudyTasks();
  closeGroupChat();closeStreakCelebration();closeFocusMode();closeSeasonalThemeCelebration();closeSettings();currentUser=null;isAdmin=false;currentProfileRole="member";featureSettings.daily_question=false;unlockedQuizIds.clear();currentProfileGems=0;currentProfileLevel=1;currentProfileGemsEnabled=true;currentProfileGemSettings={unlocked_items:[],equipped_items:{}};currentProfileVisuals={avatar_url:null,equipped_items:{}};selectedPresetAvatar="";publicProfileVisuals.clear();profilePhotoUrlCache.clear();if(shopPreviewTimer){clearTimeout(shopPreviewTimer);shopPreviewTimer=null}activeShopPreview=null;activityResetSyncAvailable=false;userPreferences={...DEFAULT_USER_PREFERENCES};onboardingProgress={...DEFAULT_ONBOARDING_PROGRESS};studyStreak={current:0,longest:0,lastActiveDate:null,freezeUsed:false,syncStatus:""};notifications=[];calendarNotifications=[];groupChatMessages=[];notificationReadIds=new Set();$("ai-assistant-launch").classList.add("hidden");setProfileIdentity("Student");setProfilePhoto(null);applyUserPreferences();applyCurrentShopTheme();renderGemBalance();renderStudyStreak();
  currentProfileXp=0;renderProfileProgression();
  groupChatMessages=[];groupChatPresence=[];chatAudioUrlCache.clear();
  document.body.classList.remove("guest-mode");
  closeNavigation();closeNotificationPanel();$("auth-view").classList.remove("hidden");$("app-view").classList.add("hidden");
  $("user-tools").classList.add("hidden");$("main-navigation").classList.add("hidden");$("nav-menu-toggle").classList.add("hidden");$("admin-nav").classList.add("hidden");
  $("notification-badge").classList.add("hidden");$("notification-list").textContent="";
}
window.addEventListener("pagehide",()=>{
  if(!currentUser||currentProfileRole==="guest")return;
  recordWebsiteUsage(true);
  void recordUserActivity("page_closed",document.querySelector(".page:not(.hidden)")?.id.replace(/^page-/,"")||null);
  const activePage=document.querySelector(".page:not(.hidden)");
  if(activePage)saveLastPage(activePage.id.replace(/^page-/,""));
});
async function signedIn(user){
  const sessionStartedAt=getSessionStartedAt(user.id);
  if(Date.now()-sessionStartedAt>=SESSION_MAX_AGE){
    try{
      const {error}=await db.auth.signOut({scope:"local"});
      if(error)throw error;
      clearSessionStartedAt(user.id);signedOut();
      showLiveNotice("Session expired","You have been logged out after 24 hours. Please log in again.");
    }catch(error){
      console.error("Could not end the expired login session.",error);
      signedOut();showNetworkNotice();
    }
    return;
  }
  if(currentUser?.id===user.id&&!$("app-view").classList.contains("hidden"))return;
  setAppLoading(true);
  leaderboardHtmlCache.clear();leaderboardRenderGeneration++;
  currentUser=user;seasonalThemeSettingReady=false;seasonalCelebrationPending=false;
  seasonalThemeSetting=null;seasonalCalendarSetting=null;birthdayPreference=null;birthdaySettingAvailable=true;seasonalCalendarFormDirty=false;seasonalPopupOpeningKey="";seasonalCelebrationShownKey="";seasonalCelebrationClaimedKey="";
  streakCelebrationPending=false;streakCelebrationPendingReset=false;dailyQuestionPopupPending=false;
  dailyQuestionPopupClaimKey="";dailyQuestionPopupClaimedKey="";dailyQuestionPopupManualKey="";
  try{
    let profileAccess=null;
    if(!isOfflineMode()){
      const {data,error}=await db.from("profiles").select("role").eq("id",user.id).single();
      if(error&&!isOfflineMode())throw error;
      if(!error)profileAccess=data;
    }
    if(!profileAccess){
      const cached=await loadOfflineSnapshot("profile-access",user.id);
      profileAccess=cached?.value||null;
    }
    if(!["member","admin","guest"].includes(profileAccess?.role))throw new Error("Could not verify this account offline. Connect once while online to prepare offline access.");
    currentProfileRole=profileAccess.role;
    if(!isOfflineMode())void saveOfflineSnapshot("profile-access",profileAccess,user.id).catch(error=>console.warn("Could not save offline account access.",error));
  }catch(error){
    console.error("Could not verify the account access role.",error);
    signedOut();message("auth-message","Could not verify account access. Check your connection and try again.",true);return;
  }
  userPreferences=loadUserPreferences();
  onboardingProgress=loadOnboardingProgress();
  if(currentProfileRole==="guest")userPreferences={...DEFAULT_USER_PREFERENCES,quizFavorites:userPreferences.quizFavorites};
  applyUserPreferences();fillSettingsForm();applyGuestMode();renderOnboardingChecklist();
  if(currentProfileRole==="guest"){studyTasks=[];renderStudyTasks()}
  else loadStudyTasks();
  renderOnboardingChecklist();
  startSessionExpiryTimer(user.id);
  if(user.user_metadata?.requires_password_setup){
    setAppLoading(false);
    $("auth-view").classList.remove("hidden");$("app-view").classList.add("hidden");
    $("auth-form").classList.add("hidden");$("forgot-password").classList.add("hidden");
    $("password-update-form").classList.remove("hidden");
    message("password-update-message","Set a password to finish creating your account.");
    return;
  }
  activityPendingSeconds=0;activityLoggingUnavailable=false;
  activeTimetableDay=weekdayIndex();notificationReadIds=loadNotificationReadIds();loadCalendarNotices();setProfileIdentity(user.user_metadata&&user.user_metadata.full_name);
  $("auth-view").classList.add("hidden");$("app-view").classList.remove("hidden");$("user-tools").classList.remove("hidden");
  $("main-navigation").classList.remove("hidden");$("nav-menu-toggle").classList.remove("hidden");
  if(currentProfileRole!=="guest")void recordUserActivity("sign_in");
  courseSelects();if(currentProfileRole!=="guest")startUsageTracking();showPage("home",true);
  if(currentProfileRole!=="guest")studyStreak.syncStatus="Checking your streak…";renderStudyStreak();
  streakCheckPending=currentProfileRole!=="guest";const profileLoad=loadProfile(),streakLoad=currentProfileRole==="guest"?Promise.resolve():profileLoad.catch(error=>console.error("Could not load settings before the study streak.",error)).then(()=>loadStudyStreak());
  void Promise.all([
    loadGemsProfile().catch(error=>{console.warn("Could not load the Gem profile before seasonal settings.",error);return false}),
    profileLoad.catch(error=>{console.warn("Could not load profile preferences before seasonal celebrations.",error);return false})
  ])
    .then(()=>loadSeasonalThemeSetting()).catch(error=>console.error("Could not initialize seasonal celebrations.",error));
  startSeasonalThemeRefresh();
  const accessSetup=Promise.allSettled([checkAdmin(),loadFeatureSettings()]);
  const dataLoads=Promise.allSettled([loadContent(),loadAttempts(),profileLoad,
    currentProfileRole==="guest"?Promise.resolve(true):loadNotifications(),
    currentProfileRole==="guest"?Promise.resolve(true):loadClassAndExamData()]);
  const setupResults=await accessSetup;
  setupResults.filter(result=>result.status==="rejected").forEach(result=>console.error("Could not finish account setup.",result.reason));
  const initialPage=getLastPage();
  showPage(initialPage,true);updateClassNotificationControls();
  activateWorkspaceTab("classes",featureEnabled("classes")?"timetable":"exams");
  activateWorkspaceTab("progress","overview");
  const leaderboardLoad=initialPage==="home"&&featureEnabled("leaderboards")?renderHomeLeaderboard():Promise.resolve();
  if(initialPage==="admin"&&isAdmin){
    try{await loadAdmin()}catch(error){console.error("Could not load the admin dashboard.",error)}
  }
  const [results,leaderboardResults,streakResults]=await Promise.all([
    dataLoads,Promise.allSettled([leaderboardLoad]),Promise.allSettled([streakLoad])
  ]);
  results.filter(result=>result.status==="rejected").forEach(result=>console.error("Could not finish loading study data.",result.reason));
  if(leaderboardResults[0].status==="rejected")console.error("Could not load the home leaderboard.",leaderboardResults[0].reason);
  if(streakResults[0].status==="rejected")console.error("Could not load the study streak.",streakResults[0].reason);
  if(currentProfileRole!=="guest"){
    startScheduleNotifications();
    if(phoneClassAlertsEnabled())void subscribeToWebPush({
      classEnabled:true,
      classTimeZone:Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC"
    });
  }
  if(currentUser?.id===user.id&&!isOfflineMode())void syncOfflineQueue();
  if(currentUser?.id===user.id){
    setAppLoading(false);
    window.setTimeout(()=>startGuideMode({automatic:true}),850);
  }
}
$("profile-shortcut").addEventListener("click",()=>showPage("profile"));
async function checkAdmin(){
  const {data,error}=await db.rpc("is_current_user_admin");
  isAdmin=!error&&data===true;
  renderAdminFeatureSettings();
  $("admin-nav").classList.toggle("hidden",!isAdmin);$("settings-admin-link").classList.toggle("hidden",!isAdmin);
  renderSeasonalThemeAdmin();
}
function renderCourses(){
  const icons={"Biochemistry":"⚗","Histology":"◉","Physiology":"♡","Embryology":"✳","Gross Anatomy":"⌘"};
  $("course-grid").innerHTML=COURSES.map(c=>`<article class="course-card"><div>${icons[c]}</div><h3>${c}</h3><p>Quizzes and learning materials for ${c.toLowerCase()}.</p><button class="button button-outline" data-course="${esc(c)}">Explore course</button></article>`).join("");
  document.querySelectorAll("[data-course]").forEach(b=>b.onclick=()=>{showPage("quizzes");$("quiz-course-filter").value=b.dataset.course;renderQuizzes()});
}
function startUsageTracking(){
  if(usageTimer)clearInterval(usageTimer);
  usageLastTick=document.visibilityState==="visible"?Date.now():null;
  usageTimer=setInterval(()=>recordWebsiteUsage(),15000);
}
function recordWebsiteUsage(final=false){
  if(!currentUser)return Promise.resolve();
  const now=Date.now();
  if(document.visibilityState==="visible"&&usageLastTick!==null){
    const elapsed=Math.min(Math.max(0,now-usageLastTick),30000);
    if(elapsed){saveWebsiteUsage(loadWebsiteUsage()+elapsed);renderWebsiteUsage();activityPendingSeconds+=Math.floor(elapsed/1000);flushActivityTime()}
  }
  const activityWrites=flushActivityTime(final);
  usageLastTick=final||document.visibilityState!=="visible"?null:now;
  return activityWrites;
}
function renderWebsiteUsage(){
  const total=$("website-usage-total");if(total)total.textContent=formatDuration(loadWebsiteUsage());
}
document.addEventListener("visibilitychange",()=>{
  if(!currentUser)return;
  if(document.visibilityState==="hidden")recordWebsiteUsage(true);
  else{
    usageLastTick=Date.now();
    void loadSeasonalThemeSetting();
    if(Date.now()-getSessionStartedAt(currentUser.id)>=SESSION_MAX_AGE)void expireAuthSession();
  }
});
function renderBulkQuizRows(){
  $("bulk-quiz-grid").innerHTML=COURSES.map(course=>`<fieldset class="bulk-quiz-course" data-course="${esc(course)}"><legend>${esc(course)}</legend><label class="bulk-course-label"><input type="checkbox" class="bulk-course-toggle"> Include in this batch</label>
    <label>Quiz title<input class="bulk-course-input" data-field="title" maxlength="140" required disabled></label>
    <label>Google Forms responder URL<input class="bulk-course-input" data-field="url" type="url" placeholder="https://docs.google.com/forms/..." required disabled></label>
    <label>Topics (optional)<input class="bulk-course-input" data-field="topics" maxlength="300" placeholder="Cell biology, membranes" disabled></label>
    <label>Question count (optional)<input class="bulk-course-input" data-field="question-count" type="number" min="1" max="5000" step="1" disabled></label>
    <div class="duration-input-pair"><label>Estimated hours (optional)<input class="bulk-course-input" data-field="estimated-hours" type="number" min="0" max="10" step="1" disabled></label>
    <label>Estimated minutes (optional)<input class="bulk-course-input" data-field="estimated-minutes" type="number" min="0" max="59" step="1" disabled></label></div>
    <label>Google Form ID (optional)<input class="bulk-course-input" data-field="form-id" disabled></label></fieldset>`).join("");
  document.querySelectorAll(".bulk-course-toggle").forEach(toggle=>toggle.addEventListener("change",()=>{
    toggle.closest(".bulk-quiz-course").querySelectorAll(".bulk-course-input").forEach(input=>{input.disabled=!toggle.checked});
  }));
}
renderBulkQuizRows();
async function restoreOfflineContent(){
  const userId=currentUser?.id;
  try{
    const [quizSnapshot,resourceSnapshot]=await Promise.all([
      loadOfflineSnapshot("quizzes",userId),loadOfflineSnapshot("resources",userId)
    ]);
    if(currentUser?.id!==userId)return;
    quizzes=Array.isArray(quizSnapshot?.value)?quizSnapshot.value:[];
    resources=Array.isArray(resourceSnapshot?.value)?resourceSnapshot.value:[];
    showOfflineSnapshotAge([quizSnapshot,resourceSnapshot].filter(Boolean).sort((a,b)=>b.updatedAt-a.updatedAt)[0]);
    renderQuizzes();
    if(currentProfileRole!=="guest")renderResources();
    renderRecentItems();renderCourses();
    if(!quizSnapshot)message("quiz-results-status","No saved quiz list is available yet. Connect once to load quizzes for offline viewing.",true);
    if(!resourceSnapshot&&currentProfileRole!=="guest")console.info("No saved study-library list is available offline yet.");
  }catch(error){
    console.error("Could not restore saved study content.",error);
    message("quiz-results-status",`Saved study content could not be opened: ${error.message}`,true);
  }
}
async function loadContent(){
  if(isOfflineMode()){await restoreOfflineContent();return}
  const userId=currentUser?.id;
  const quizSelect="id,course,title,description,topics,difficulty,question_count,estimated_minutes,is_published,required_level,gem_cost,prerequisite_quiz_id,is_mock_exam,scheduled_at,created_at";
  const quizRequest=db.from("quizzes").select(quizSelect)
    .eq("is_published",true).order("created_at",{ascending:false});
  const resourceRequest=currentProfileRole==="guest"
    ?Promise.resolve({data:[],error:null})
    :db.from("resources").select("*").eq("is_published",true).order("created_at",{ascending:false});
  let [q,r]=await Promise.all([quizRequest,resourceRequest]);
  quizPreviewMetadataUnavailable=false;
  if(q.error&&missingQuizPreviewColumn(q.error)){
    const fallbackSelect=quizSelect.replace(",question_count,estimated_minutes","");
    const fallback=await db.from("quizzes").select(fallbackSelect)
      .eq("is_published",true).order("created_at",{ascending:false});
    if(!fallback.error){
      q=fallback;quizPreviewMetadataUnavailable=true;
      console.warn("Quiz preview metadata is unavailable; showing published quizzes without estimates. Apply migration 12.");
    }else q=fallback;
  }
  const warning=$("quiz-metadata-warning");
  warning.classList.toggle("hidden",!quizPreviewMetadataUnavailable);
  warning.textContent=quizPreviewMetadataUnavailable
    ?"Published quizzes are shown without question-count or time estimates because migration 12 is missing. Apply supabase/migrations/12_quiz_previews_student_feedback.sql to restore those previews."
    :"";
  if(q.error){console.error("Could not load available quizzes.",q.error);message("quiz-results-status","Quizzes could not be loaded: "+q.error.message,true);quizzes=[]}
  else quizzes=q.data||[];
  if(r.error){console.error("Could not load study resources.",r.error);resources=[]}
  else resources=r.data||[];
  if(!q.error)void saveOfflineSnapshot("quizzes",quizzes,userId).catch(error=>console.warn("Could not save the offline quiz list.",error));
  if(!r.error)void saveOfflineSnapshot("resources",resources,userId).catch(error=>console.warn("Could not save the offline study-library list.",error));
  if(isOfflineMode()){await restoreOfflineContent();return}
  renderQuizzes();
  if(currentProfileRole!=="guest")renderResources();
  renderRecentItems();renderCourses();
}
function missingQuizPreviewColumn(error){
  if(error?.code!=="42703"&&!/does not exist|could not find.*column|schema cache/i.test(String(error?.message||"")))return false;
  return /question_count|estimated_minutes/i.test(`${error?.message||""} ${error?.details||""} ${error?.hint||""}`);
}
function recordRecentItem(kind,id){
  if(!currentUser||currentProfileRole==="guest"||!["quiz","resource"].includes(kind)||!/^\d+$/.test(String(id)))return;
  const recentItems=[{kind,id:String(id),visitedAt:new Date().toISOString()},...(userPreferences.recentItems||[])
    .filter(item=>(item.kind!=="quiz"||Date.now()-Date.parse(item.visitedAt)<RECENT_QUIZ_TTL)&&
      (item.kind!==kind||String(item.id)!==String(id)))].slice(0,8);
  void savePersonalPreferences({recentItems},"recent-items-status","Recent items synced to your account.");
  renderRecentItems();
}
function pruneExpiredRecentQuizItems(now=Date.now()){
  const recentItems=userPreferences.recentItems||[];
  const active=recentItems.filter(item=>item.kind!=="quiz"||now-Date.parse(item.visitedAt)<RECENT_QUIZ_TTL);
  if(active.length===recentItems.length)return false;
  userPreferences=sanitizeUserPreferences({...userPreferences,recentItems:active});
  if(currentUser&&currentProfileRole!=="guest")void savePersonalPreferences({recentItems:active},null,"");
  return true;
}
function scheduleRecentItemsExpiry(){
  if(recentItemsExpiryTimer){clearTimeout(recentItemsExpiryTimer);recentItemsExpiryTimer=null}
  const expiries=(userPreferences.recentItems||[]).filter(item=>item.kind==="quiz")
    .map(item=>Date.parse(item.visitedAt)+RECENT_QUIZ_TTL).filter(Number.isFinite);
  if(!expiries.length)return;
  const userId=currentUser?.id,nextExpiry=Math.min(...expiries);
  recentItemsExpiryTimer=setTimeout(()=>{
    recentItemsExpiryTimer=null;
    if(currentUser?.id!==userId)return;
    pruneExpiredRecentQuizItems();void renderRecentItems();
  },Math.max(0,nextExpiry-Date.now()+1));
}
async function openQuizForm(quizId,button){
  if(!currentUser||!/^\d+$/.test(String(quizId)))return;
  const statusId=button?.closest("#recent-items-list")?"recent-items-status":"quiz-results-status";
  if(isOfflineMode()){message(statusId,"Google Forms quizzes need an internet connection.");return}
  const popup=window.open("about:blank","_blank");
  if(!popup){message(statusId,"Allow pop-ups for this site to open quizzes.",true);return}
  popup.opener=null;
  if(button)button.disabled=true;
  let result;
  try{result=await db.rpc("get_quiz_url",{p_quiz_id:Number(quizId)})}
  catch(error){popup.close();message(statusId,"Could not verify quiz access: "+error.message,true);return}
  finally{if(button)button.disabled=false}
  const {data,error}=result;
  if(error){popup.close();message(statusId,error.message,true);return}
  if(!data||typeof data.url!=="string"||!safeUrl(data.url)){
    popup.close();message(statusId,"The server did not return a valid quiz link.",true);return;
  }
  if(popup.closed)return;
  popup.location.replace(data.url);
  recordRecentItem("quiz",quizId);
}
async function renderRecentItems(){
  const list=$("recent-items-list");if(!list)return;
  pruneExpiredRecentQuizItems();scheduleRecentItemsExpiry();
  const requestId=++recentRenderId;
  const entries=(userPreferences.recentItems||[]).map(item=>{
    const data=item.kind==="quiz"?quizzes.find(row=>String(row.id)===item.id):resources.find(row=>String(row.id)===item.id);
    return data?{...item,data}:null;
  }).filter(Boolean);
  if(!entries.length){
    list.innerHTML='<p class="muted">Your recent quizzes and resources will appear here as you study.</p>';return;
  }
  const resolved=await Promise.all(entries.map(async item=>{
    if(item.kind==="quiz")return {...item,url:null,error:null};
    try{return {...item,...await getResourceLink(item.data)}}
    catch(error){console.error("Could not load a recent study resource.",error);return {...item,url:null,error:error.message}}
  }));
  if(requestId!==recentRenderId)return;
  list.innerHTML=resolved.map(item=>{
    const link=item.kind==="quiz"
      ?`<button class="button button-outline" type="button" data-open-quiz="${esc(item.id)}" ${isOfflineMode()?"disabled":""}>${isOfflineMode()?"Available online":"Open again ↗"}</button>`
      :item.url&&(safeUrl(item.url)||item.cachedOffline===true)
        ?`<a class="button button-outline" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer" data-recent-kind="resource" data-recent-id="${esc(item.id)}">Open again ↗</a>`
        :'<span class="field-help">This item is no longer available.</span>';
    return `<article class="recent-item"><div><span class="tag">${esc(item.kind==="quiz"?"Quiz":"Resource")} • ${esc(item.data.course)}</span><h3>${esc(item.data.title)}</h3><time datetime="${esc(item.visitedAt)}">Opened ${esc(formatDateTime(item.visitedAt))}</time></div>${link}</article>`;
  }).join("");
}
async function loadClassAndExamData(){
  if(!currentUser||currentProfileRole==="guest")return;
  const userId=currentUser.id;
  if(isOfflineMode()){
    try{
      const [classSnapshot,examSnapshot]=await Promise.all([
        loadOfflineSnapshot("class-timetable",userId),loadOfflineSnapshot("mb-exams",userId)
      ]);
      if(currentUser?.id!==userId)return false;
      scheduleDataLoaded=!!(classSnapshot||examSnapshot);
      classSessions=Array.isArray(classSnapshot?.value)?classSnapshot.value:[];
      mbExams=Array.isArray(examSnapshot?.value)?examSnapshot.value:[];
      scheduleLoadError=scheduleDataLoaded?"Offline · showing your saved timetable and exams.":"No saved timetable is available offline yet.";
      showOfflineSnapshotAge([classSnapshot,examSnapshot].filter(Boolean).sort((a,b)=>b.updatedAt-a.updatedAt)[0]);
      renderTimetable();renderExams();renderExamStudyPlan();renderExamReadiness();
      return scheduleDataLoaded;
    }catch(error){
      console.error("Could not restore saved classes and exams.",error);
      scheduleDataLoaded=false;scheduleLoadError=`Saved timetable could not be opened: ${error.message}`;
      renderTimetable();renderExams();renderExamStudyPlan();renderExamReadiness();return false;
    }
  }
  const [classes,exams]=await Promise.all([
    db.from("class_timetable").select("*").order("day_of_week").order("start_time"),
    db.from("mb_exams").select("*").order("starts_at")
  ]);
  if(currentUser?.id!==userId)return false;
  if(classes.error||exams.error){
    const error=classes.error||exams.error;
    if(isOfflineMode())return await loadClassAndExamData();
    scheduleDataLoaded=false;classSessions=[];mbExams=[];
    console.error("Could not load class and exam schedules.",error);
    const detail=error.code==="PGRST205"
      ?"Run the latest schema.sql in Supabase to enable classes and exams."
      :"Could not load the timetable: "+error.message;
    scheduleLoadError=detail;renderTimetable();renderExams();renderExamStudyPlan();renderExamReadiness();
    return false;
  }
  scheduleDataLoaded=true;scheduleLoadError=null;classSessions=classes.data||[];mbExams=exams.data||[];
  void saveOfflineSnapshot("class-timetable",classSessions,userId).catch(cacheError=>console.warn("Could not save classes for offline viewing.",cacheError));
  void saveOfflineSnapshot("mb-exams",mbExams,userId).catch(cacheError=>console.warn("Could not save exams for offline viewing.",cacheError));
  if(!document.querySelector(".day-tab[aria-selected='true']"))activeTimetableDay=weekdayIndex();
  renderTimetable();renderExams();renderExamStudyPlan();renderExamReadiness();
  return true;
}
function classStatus(session,date=new Date()){
  if(dayNumber(date)!==Number(session.day_of_week))return "upcoming";
  const [startHour,startMinute]=session.start_time.split(":").map(Number);
  const [endHour,endMinute]=session.end_time.split(":").map(Number);
  const start=new Date(date);start.setHours(startHour,startMinute,0,0);
  const end=new Date(date);end.setHours(endHour,endMinute,0,0);
  if(date<start)return "upcoming";
  return date<end?"started":"ended";
}
function renderTimetable(){
  const tabs=$("timetable-day-tabs");if(!tabs)return;
  const now=new Date(),today=weekdayIndex(now),isWeekday=now.getDay()>=1&&now.getDay()<=5;
  tabs.innerHTML=WEEKDAYS.map((day,index)=>`<button class="day-tab${activeTimetableDay===index?" active":""}" type="button" role="tab" aria-selected="${activeTimetableDay===index}" data-timetable-day="${index}">${day}${isWeekday&&today===index?'<span class="today-label">Today</span>':""}</button>`).join("");
  tabs.querySelectorAll("[data-timetable-day]").forEach(button=>button.addEventListener("click",()=>{
    activeTimetableDay=Number(button.dataset.timetableDay);renderTimetable();
  }));
  const selectedDate=new Date(),selectedJsDay=(activeTimetableDay+1)%7,jsDay=selectedDate.getDay();
  const dateOffset=jsDay===0||jsDay===6?(1-jsDay+7)%7:selectedJsDay-jsDay;
  selectedDate.setDate(selectedDate.getDate()+dateOffset);
  $("timetable-date").textContent=formatDateTime(selectedDate,{weekday:"long",month:"long",day:"numeric"});
  if(!scheduleDataLoaded){$("class-timetable").textContent=scheduleLoadError||"The class timetable is unavailable.";return}
  const rows=classSessions.filter(item=>Number(item.day_of_week)===activeTimetableDay+1)
    .sort((a,b)=>a.start_time.localeCompare(b.start_time));
  $("class-timetable").innerHTML=rows.length?rows.map(item=>{
    const status=activeTimetableDay===today?classStatus(item,new Date()):"upcoming",label=status==="started"?"In progress":status==="ended"?"Ended":"Upcoming";
    return `<article class="class-session class-${status}"><div class="class-session-time"><strong>${esc(formatTime(item.start_time))}</strong><span>to ${esc(formatTime(item.end_time))}</span></div><div class="class-session-info"><span class="tag">${esc(item.course)}</span><h3>${esc(item.title)}</h3><p>Lecturer: ${esc(item.lecturer)}</p></div><span class="class-status">${label}</span></article>`;
  }).join(""):'<p class="muted">No lectures are scheduled for this day.</p>';
}
function examCountdown(startsAt,now=new Date()){
  const start=new Date(startsAt);
  if(start<=now)return "Started";
  const today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
  const examDay=new Date(start.getFullYear(),start.getMonth(),start.getDate());
  const days=Math.max(0,Math.ceil((examDay-today)/DAY_MILLISECONDS));
  if(days===0)return "Today";
  return `${days} day${days===1?"":"s"} to go`;
}
function renderExams(){
  const list=$("exam-list");if(!list)return;
  if(!scheduleDataLoaded){list.textContent=scheduleLoadError||"The exam timetable is unavailable.";return}
  const now=new Date(),upcoming=mbExams.filter(exam=>new Date(exam.ends_at)>=now);
  list.innerHTML=upcoming.length?upcoming.map(exam=>`<article class="exam-card">
    <div class="exam-countdown"><strong>${esc(examCountdown(exam.starts_at,now))}</strong><span>until exam</span></div>
    <div class="exam-details"><span class="tag">${esc(exam.course)} • ${esc(exam.exam_type)}</span><h3>${esc(exam.exam_name)}</h3>
      <p>Starts ${esc(formatDateTime(exam.starts_at))}</p><p>Ends ${esc(formatDateTime(exam.ends_at))}</p></div>
  </article>`).join(""):'<p class="muted">No upcoming exams have been scheduled.</p>';
}
function renderExamStudyPlan(){
  const select=$("exam-study-plan-exam"),submit=$("exam-study-plan-submit");
  if(!select||!submit)return;
  const selected=select.value,now=Date.now();
  const upcoming=mbExams.filter(exam=>Number.isFinite(Date.parse(exam.starts_at))&&Date.parse(exam.starts_at)>now)
    .sort((a,b)=>Date.parse(a.starts_at)-Date.parse(b.starts_at));
  if(!currentUser||currentProfileRole==="guest"){
    select.innerHTML='<option value="">Sign in as a member to create a plan</option>';
  }else if(!scheduleDataLoaded){
    select.innerHTML=`<option value="">${esc(scheduleLoadError||"Exam schedule unavailable")}</option>`;
  }else if(!upcoming.length){
    select.innerHTML='<option value="">No upcoming exams scheduled</option>';
  }else{
    select.innerHTML='<option value="">Choose an exam</option>'+upcoming.map(exam=>`<option value="${esc(exam.id)}">${esc(exam.course)} · ${esc(exam.exam_name)} · ${esc(formatDateTime(exam.starts_at))}</option>`).join("");
    if(upcoming.some(exam=>String(exam.id)===selected))select.value=selected;
  }
  select.disabled=!studyTasksAvailable||!upcoming.length||!currentUser||currentProfileRole==="guest";
  submit.disabled=select.disabled;
}
function generateExamStudyTasks(examId,hoursPerWeek){
  if(!studyTasksAvailable){message("exam-study-plan-status","Study tasks are unavailable because saved task data could not be read.",true);return}
  const exam=mbExams.find(item=>String(item.id)===String(examId));
  if(!exam){message("exam-study-plan-status","Choose an upcoming exam from the list.",true);return}
  if(!Number.isFinite(hoursPerWeek)||hoursPerWeek<0.5||hoursPerWeek>20){
    message("exam-study-plan-status","Enter between 0.5 and 20 study hours per week.",true);return;
  }
  const today=new Date();today.setHours(0,0,0,0);
  const examDay=new Date(exam.starts_at);examDay.setHours(0,0,0,0);
  const daysUntil=Math.ceil((examDay-today)/DAY_MILLISECONDS);
  if(daysUntil<1){message("exam-study-plan-status","This exam is today or has started; choose another upcoming exam.",true);return}
  const planId=`exam:${exam.id}`;
  if(studyTasks.some(task=>task.planId===planId)){
    message("exam-study-plan-status","Study tasks for this exam are already in your list. Complete or remove them before generating the next week.",true);return;
  }
  const daysToSchedule=Math.min(7,daysUntil);
  const sessionCount=Math.min(20,Math.max(1,Math.min(Math.ceil(hoursPerWeek),daysToSchedule*3)));
  if(studyTasks.length+sessionCount>50){
    message("exam-study-plan-status",`This plan needs ${sessionCount} tasks, but your list can hold 50. Remove some tasks and try again.`,true);return;
  }
  const sessionMinutes=Math.max(15,Math.round((hoursPerWeek*60)/sessionCount));
  const generated=[];
  for(let index=0;index<sessionCount;index++){
    const offset=Math.min(daysToSchedule-1,Math.floor(index*daysToSchedule/sessionCount));
    const due=new Date(today);due.setDate(due.getDate()+offset);
    generated.push({
      id:`${Date.now()}-${Math.random().toString(36).slice(2,8)}-${index}`,
      title:`${exam.course}: ${exam.exam_name} · ${sessionMinutes} min`,
      dueDate:localDateKey(due),completed:false,planId
    });
  }
  if(saveStudyTasks([...studyTasks,...generated])){
    message("exam-study-plan-status",`${generated.length} task${generated.length===1?"":"s"} created for the next ${daysToSchedule} day${daysToSchedule===1?"":"s"} at ${hoursPerWeek} hours per week. Complete or remove them before generating the next week.`);
  }
}
function startScheduleNotifications(){
  if(currentProfileRole==="guest")return;
  if(liveNoticeTimer)clearInterval(liveNoticeTimer);
  const check=()=>{
    if(!currentUser)return;
    const now=new Date(),today=localDateKey(now),minuteOfDay=now.getHours()*60+now.getMinutes();
    const calendarExpired=pruneExpiredCalendarNotices(now),announcementsExpired=pruneExpiredAnnouncements(now.getTime());
    if(calendarExpired||announcementsExpired)renderNotifications();
    const showInApp=featureEnabled("schedule_reminders")&&userPreferences.scheduleAlerts,showClassInApp=showInApp&&featureEnabled("classes");
    const showPhone=phoneClassAlertsEnabled()&&featureEnabled("classes");
    const classExpiresAt=new Date(now.getTime()+CLASS_NOTIFICATION_TTL).toISOString();
    if(showClassInApp||showPhone){
      for(const session of classSessions){
        if(Number(session.day_of_week)!==dayNumber(now))continue;
        const start=session.start_time.split(":").map(Number),end=session.end_time.split(":").map(Number);
        const startMinute=start[0]*60+start[1],endMinute=end[0]*60+end[1];
        const startId=`class-${session.id}-${today}-start`,endId=`class-${session.id}-${today}-end`;
        if(showClassInApp&&minuteOfDay>=startMinute){
          const title=`${session.course} class has started`,body=`${session.title} with ${session.lecturer} ${minuteOfDay<endMinute?"is now in session.":"started earlier today."}`;
          addCalendarNotice(startId,title,body,classExpiresAt);
        }
        if(showPhone&&minuteOfDay>=startMinute&&minuteOfDay<startMinute+5){
          const title=`${session.course} class has started`,body=`${session.title} with ${session.lecturer} is now in session.`;
          showPhoneClassNotice(startId,title,body);
        }
        if(showClassInApp&&minuteOfDay>=endMinute){
          const title=`${session.course} class has ended`,body=`${session.title} with ${session.lecturer} has finished.`;
          addCalendarNotice(endId,title,body,classExpiresAt);
        }
        if(showPhone&&minuteOfDay>=endMinute&&minuteOfDay<endMinute+5){
          const title=`${session.course} class has ended`,body=`${session.title} with ${session.lecturer} has finished.`;
          showPhoneClassNotice(endId,title,body);
        }
      }
    }
    if(showInApp&&featureEnabled("exams"))for(const exam of mbExams){
      const start=new Date(exam.starts_at),days=Math.round((new Date(start.getFullYear(),start.getMonth(),start.getDate())-new Date(now.getFullYear(),now.getMonth(),now.getDate()))/DAY_MILLISECONDS);
      const reminderDays=[30,7,1];
      if(reminderDays.includes(days)){
        addCalendarNotice(`exam-${exam.id}-${days}d-${today}`,`${exam.exam_name} is ${days===30?"one month":days===7?"one week":"one day"} away`,`${exam.course} ${exam.exam_type} starts ${formatDateTime(start)}.`);
      }
    }
  };
  check();liveNoticeTimer=setInterval(()=>{check();if(scheduleDataLoaded){renderTimetable();renderExams()}},15000);
}
async function renderHomeLeaderboard(){
  if(isOfflineMode())return;
  const box=$("home-leaderboard-content");if(!box||!currentUser||currentProfileRole==="guest")return;
  box.setAttribute("aria-busy","true");if(!box.textContent.trim())box.innerHTML=loadingMessage("Loading rankings…");
  try{
    const rows=(await getView("overall_leaderboard")).sort((a,b)=>b.average_percentage-a.average_percentage);
    await hydratePublicProfileVisuals(rows);
    const rank=rows.findIndex(row=>row.user_id===currentUser.id);
    $("home-leaderboard-rank").innerHTML=rank>=0?rank<3?`${medal(rank+1)} <span>${rank+1}</span>`:`<span class="ordinal-rank">${medal(rank+1)}</span>`:"—";
    $("home-leaderboard-label").textContent=rank>=0?"Your overall rank":$("leaderboard-opt-in").checked?"Waiting for 3 students with verified scores":"Opt in; ranking starts after 3 students qualify";
    box.innerHTML=rows.length?rows.map((row,index)=>{
      const profile=publicProfileVisuals.get(row.user_id),title=avatarTitle(profile);
      return `<button type="button" class="home-leader-row leaderboard-member-row" data-public-profile="${esc(row.user_id)}" data-public-rank="${index+1}"><span class="medal${index>=3?" ordinal-rank":""}">${index===0?'🏆':medal(index+1)}</span>${avatarMarkup(row.display_name,row.user_id,"leader-avatar")}<span class="home-leader-name"><strong>${esc(row.display_name)}${row.user_id===currentUser.id?" (you)":""}</strong>${title?`<small style="--title-color:${esc(title.color||"var(--teal)")}">${esc(title.symbol||"")} ${esc(title.name)}</small>`:""}${leaderboardProgress(profile)}</span><span>${Number(row.average_percentage).toFixed(1)}%</span></button>`;
    }).join(""):'<p class="muted">No rankings yet. At least three opted-in students need a verified score before rankings appear.</p>';
  }catch(error){box.innerHTML=`<p class="muted">Could not load leaderboard: ${esc(error.message)}</p>`}
  finally{
    box.removeAttribute("aria-busy");
    if("IntersectionObserver" in window){
      const observer=new IntersectionObserver(entries=>{
        entries.forEach(entry=>{
          if(!entry.isIntersecting)return;
          entry.target.querySelectorAll(".leaderboard-member-row").forEach((row,index)=>{
            row.style.transitionDelay=`${Math.min(index*55,330)}ms`;
            row.classList.add("is-overtaking");
            setTimeout(()=>row.classList.remove("is-overtaking"),1200);
          });
          observer.unobserve(entry.target);
        });
      },{threshold:.25});
      observer.observe(box);
    }
  }
}
function medal(rank){
  if(rank===1)return "🥇";
  if(rank===2)return "🥈";
  if(rank===3)return "🥉";
  const suffix=rank%100>=11&&rank%100<=13?"th":rank%10===1?"st":rank%10===2?"nd":rank%10===3?"rd":"th";
  return `${rank}${suffix}`;
}
async function openPublicProfile(userId,rank){
  if(currentProfileRole==="guest"||!["member","admin"].includes(currentProfileRole))return;
  let profileRank=Number.isInteger(rank)&&rank>0?rank:null;
  if(!profileRank){
    try{
      const rows=(await getView("overall_leaderboard")).sort((a,b)=>b.average_percentage-a.average_percentage);
      const index=rows.findIndex(row=>row.user_id===userId);
      if(index>=0)profileRank=index+1;
    }catch(error){console.warn("Could not load a leaderboard rank for the public profile.",error)}
  }
  const {data,error}=await db.from("member_public_profiles").select("id,display_name,avatar_url,level,xp,equipped_items,school,clinical_interests").eq("id",userId).single();
  if(error||!data)return;
  data.avatar_storage_path=profilePhotoObjectPath(data.id,data.avatar_url);
  try{data.avatar_url=await signedProfilePhotoUrl(data.id,data.avatar_url)}
  catch(photoError){console.warn("Could not sign the public profile photo.",photoError);data.avatar_url=null}
  if(currentProfileRole==="guest")return;
  data.visualsLoadedAt=Date.now();
  publicProfileVisuals.set(userId,data);
  const title=avatarTitle(data);
  const avatar=avatarMarkup(data.display_name,userId,"public-profile-avatar",data);
  const level=Math.max(1,Number(data.level)||1);
  let studyStatsMarkup="";
  try{
    const {data:statsData,error:statsError}=await db.rpc("get_public_member_study_stats",{p_user_id:userId});
    if(statsError)throw statsError;
    const stats=Array.isArray(statsData)?statsData[0]:statsData;
    if(!stats)throw new Error("No public study statistics were returned.");
    const streakValue=stats.current_streak===null||stats.current_streak===undefined?"Private":`${Math.max(0,Number(stats.current_streak)||0)} days`;
    const topCourseAverage=stats.top_course&&stats.top_course_average!==null&&stats.top_course_average!==undefined
      ?`<small>Average ${esc(Number(stats.top_course_average).toFixed(1))}%</small>`:"";
    studyStatsMarkup=`<section class="public-profile-study" aria-label="Public study statistics"><h3>Study highlights</h3><div class="public-profile-study-grid"><article><span>Top-performing course</span><strong>${esc(stats.top_course||"Not enough verified results")}</strong>${topCourseAverage}</article><article><span>Quizzes completed</span><strong>${Math.max(0,Number(stats.quizzes_completed)||0)}</strong></article><article><span>Study streak</span><strong>${esc(streakValue)}</strong></article></div><p>Top course is ranked by average verified score. Quiz counts use unique course/title pairs. Streaks are shown only with the member's separate consent.</p></section>`;
  }catch(statsError){
    const statsMessage=/get_public_member_study_stats|schema cache|function .* does not exist/i.test(statsError.message||"")
      ?"Public study highlights are unavailable. Apply supabase/migrations/17_public_profile_study_stats.sql and reload."
      :`Public study highlights could not be loaded: ${statsError.message}`;
    studyStatsMarkup=`<p class="public-profile-stats-error" role="status">${esc(statsMessage)}</p>`;
  }
  const displayName=esc(data.display_name||"Student"),levelTitle=esc(levelTitleFor(level)),xp=Math.max(0,Number(data.xp)||0);
  const titleMarkup=title?`<p class="public-profile-title" style="--title-color:${esc(title.color||"var(--teal)")}">${esc(title.symbol||"")} ${esc(title.name)}</p>`:"";
  $("public-profile-content").innerHTML=`<div class="public-profile-shell">
    <header class="public-profile-hero">
      <div class="public-profile-hero-top"><div><p class="eyebrow">PUBLIC MEMBER PROFILE</p><h2 id="public-profile-name">${displayName}</h2></div><div class="public-profile-rank" role="group" aria-label="Leaderboard rank"><span>RANK</span><strong>${profileRank?`#${profileRank}`:"—"}</strong></div></div>
      <div class="public-profile-identity-row"><div class="public-profile-avatar-wrap">${avatar}<span class="public-profile-level-badge">LV ${level}</span></div><div class="public-profile-identity-copy"><p class="public-profile-level-title">${levelTitle}</p>${titleMarkup}</div></div>
    </header>
    <section class="public-profile-stats" aria-label="Profile progression"><article><span>Scholar level</span><strong>${level}</strong><small>Current level</small></article><article><span>Experience points</span><strong>${xp}</strong><small>XP earned</small></article></section>
    ${studyStatsMarkup}
    <section class="public-profile-academic" aria-label="Academic profile"><h3>Academic profile</h3><div class="public-profile-academic-grid"><article><span>School</span><strong>${esc(data.school||"Not set")}</strong></article><article><span>Clinical interests</span><strong>${esc(data.clinical_interests||"Not set")}</strong></article></div></section>
  </div>`;
  const modal=$("public-profile-modal");modal.classList.add("is-open");modal.setAttribute("aria-hidden","false");document.body.classList.add("dialog-open");
  pushAppOverlayHistory("public-profile");
}
function closePublicProfile(){
  const modal=$("public-profile-modal");if(!modal)return;
  const wasOpen=modal.classList.contains("is-open");
  modal.classList.remove("is-open");modal.setAttribute("aria-hidden","true");document.body.classList.remove("dialog-open");
  if(wasOpen)closeAppOverlayHistory("public-profile");
  maybeOpenNextAutomaticPopup();
}
$("public-profile-close").addEventListener("click",closePublicProfile);
$("public-profile-modal").addEventListener("click",event=>{if(event.target.id==="public-profile-modal")closePublicProfile()});
function quizAttemptsFor(quiz){
  const normalizeText=value=>String(value||"").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
  const targetTitle=normalizeText(quiz.title),targetCourse=normalizeText(quiz.course);
  return attempts.filter(attempt=>{
    if(attempt.quiz_id!==null&&attempt.quiz_id!==undefined)return String(attempt.quiz_id)===String(quiz.id);
    const attemptTitle=normalizeText(attempt.quiz_title);
    const titleMatches=attemptTitle===targetTitle||attemptTitle===`${targetTitle}s`||targetTitle===`${attemptTitle}s`;
    return normalizeText(attempt.course)===targetCourse&&titleMatches;
  });
}
function renderQuizzes(){
  const guest=currentProfileRole==="guest";
  const topicSelect=$("quiz-topic-filter"),previousTopic=topicSelect.value;
  const allTopics=[...new Set(quizzes.flatMap(quiz=>Array.isArray(quiz.topics)?quiz.topics.filter(topic=>typeof topic==="string"&&topic.trim()):[]))]
    .sort((a,b)=>a.localeCompare(b));
  topicSelect.innerHTML='<option value="all">All topics</option>'+allTopics.map(topic=>`<option value="${esc(topic)}">${esc(topic)}</option>`).join("");
  if(allTopics.includes(previousTopic))topicSelect.value=previousTopic;
  const course=$("quiz-course-filter").value||"all",difficulty=$("quiz-difficulty-filter").value||"all";
  const topic=topicSelect.value||"all",query=$("quiz-search").value.trim().toLocaleLowerCase();
  const favorites=new Set(guest?[]:userPreferences.quizFavorites||[]),favoritesOnly=!guest&&$("quiz-favorites-only").checked;
  const categoryRows=quizzes.filter(quiz=>{
    const mockExam=quiz.is_mock_exam===true;
    if(activeQuizCategory==="mock-exams")return mockExam;
    if(mockExam)return false;
    const completed=quizAttemptsFor(quiz).length>0;
    return activeQuizCategory==="completed"?completed:!completed;
  });
  const rows=categoryRows.filter(quiz=>{
    const topics=Array.isArray(quiz.topics)?quiz.topics:[];
    const searchable=[quiz.title,quiz.description,quiz.course,quiz.difficulty,...topics].filter(Boolean).join(" ").toLocaleLowerCase();
    return (course==="all"||quiz.course===course)&&(difficulty==="all"||(quiz.difficulty||"Practice")===difficulty)&&
      (topic==="all"||topics.includes(topic))&&(!query||searchable.includes(query))&&
      (!favoritesOnly||favorites.has(String(quiz.id)));
  });
  const categoryNames={"uncompleted":"locked or uncompleted quizzes","completed":"completed quizzes","mock-exams":"mock examinations"};
  $("quiz-category-description").textContent={
    "uncompleted":"Browse quizzes you have not completed. Locked quizzes show their contents, Gem cost, and prerequisites before you unlock.",
    "completed":"Review your recorded scores and answer reviews, or retake a completed quiz.",
    "mock-exams":"Comprehensive, course-based mock examinations published by your administrator."
  }[activeQuizCategory];
  $("quiz-results-status").textContent=`${rows.length} ${categoryNames[activeQuizCategory]} found.`;
  $("quiz-list").innerHTML=rows.length?rows.map(quiz=>{
    const favorite=favorites.has(String(quiz.id)),topics=Array.isArray(quiz.topics)?quiz.topics:[];
    const quizAttempts=quizAttemptsFor(quiz),completed=quizAttempts.length>0;
    const requiredLevel=Number(quiz.required_level)||1,gemCost=QUIZ_UNLOCK_GEM_COST;
    const levelLocked=currentProfileLevel<requiredLevel;
    const prerequisiteQuiz=quiz.prerequisite_quiz_id&&quizzes.find(item=>String(item.id)===String(quiz.prerequisite_quiz_id));
    const prerequisiteLocked=Boolean(quiz.prerequisite_quiz_id)&&(!prerequisiteQuiz||quizAttemptsFor(prerequisiteQuiz).length===0);
    const alreadyUnlocked=unlockedQuizIds.has(String(quiz.id));
    const gemLocked=!guest&&gemCost>0&&!alreadyUnlocked;
    const completedAccess=completed;
    const locked=!completedAccess&&(levelLocked||prerequisiteLocked||gemLocked);
    const requirements=[
      currentProfileRole==="guest"?"Sign in with a member account to unlock":"",
      levelLocked?`Reach Level ${requiredLevel} (you are Level ${currentProfileLevel})`:"",
      prerequisiteLocked?`Complete "${prerequisiteQuiz?.title||"the prerequisite quiz"}" first`:"",
      gemLocked?`Spend ${gemCost} Gems to unlock`:""
    ].filter(Boolean);
    const action=locked
      ?`<button class="button button-outline" type="button" data-unlock-quiz="${esc(quiz.id)}" ${currentProfileRole==="guest"||gemCost===0||isOfflineMode()?"disabled":""}>${isOfflineMode()?"Connect to unlock":currentProfileRole==="guest"?"Member access required":gemCost?`Unlock for ${gemCost} Gems`:"Locked"}</button>`
      :`${completed?'<button class="button button-outline" type="button" data-quiz-progress>Review scores &amp; answers</button>':""}<button class="button button-primary" type="button" data-open-quiz="${esc(quiz.id)}" ${isOfflineMode()?"disabled":""}>${isOfflineMode()?"Available online":completed?"Retake quiz":"Open Google Form ↗"}</button>`;
    const latest=quizAttempts[0],resultSummary=latest?`<p class="quiz-completion-summary">Latest result: ${Number(latest.score)} / ${Number(latest.total_marks)} (${(100*Number(latest.score)/Number(latest.total_marks)).toFixed(1)}%) · ${quizAttempts.length} attempt${quizAttempts.length===1?"":"s"}</p>`:"";
    const typeLabel=quiz.is_mock_exam?"Mock examination":"Practice quiz";
    const quizQuestionCount=Number(quiz.question_count),quizEstimatedMinutes=Number(quiz.estimated_minutes);
    const quizQuestionLabel=Number.isInteger(quizQuestionCount)&&quizQuestionCount>0?`${quizQuestionCount}`:"Not set";
    const quizTimeLabel=Number.isInteger(quizEstimatedMinutes)&&quizEstimatedMinutes>0?formatDurationMinutes(quizEstimatedMinutes):"Not set";
    const unlockPreview=!completed?`<section class="quiz-unlock-preview" aria-label="Quiz access details">
      <strong>${locked?"What you'll unlock":"Quiz access"}</strong>
      <p>Access to <b>${esc(quiz.title)}</b> in Google Forms, with your attempts tracked in Results &amp; Progress.</p>
      <div class="quiz-preview-facts"><span><strong>Questions</strong>${quizQuestionLabel}</span><span><strong>Estimated time</strong>${quizTimeLabel}</span></div>
      <span class="quiz-unlock-requirements-heading">${locked?"Before you unlock":"Status"}</span>
      <ul>${(locked?requirements:["Available now — ready to open"]).map(requirement=>`<li>${esc(requirement)}</li>`).join("")}</ul>
    </section>`:"";
    return `<article class="content-card quiz-gated-card ${locked?"is-locked":""} ${completed?"is-completed":""}"><span class="tag">${esc(quiz.course)} • ${esc(typeLabel)}${!quiz.is_mock_exam?` • ${esc(quiz.difficulty||"Practice")}`:""}</span><h3>${esc(quiz.title)}</h3><p>${esc(quiz.description||"Open the quiz to begin.")}</p>${resultSummary}${topics.length?`<div class="quiz-topic-tags">${topics.map(item=>`<span class="quiz-topic-tag">${esc(item)}</span>`).join("")}</div>`:""}${unlockPreview}${locked?`<div class="quiz-lock-overlay" role="status"><span aria-hidden="true">🔒</span><strong>Locked</strong><small>${requirements.map(esc).join(" • ")}</small></div>`:""}<div class="quiz-card-actions">${action}${!guest&&activeQuizCategory!=="completed"?`<button class="button button-outline quiz-favorite-button" type="button" data-favorite-quiz="${esc(quiz.id)}" aria-pressed="${favorite}" aria-label="${favorite?"Remove from":"Add to"} favorites: ${esc(quiz.title)}">${favorite?"★ Saved":"☆ Save"}</button>`:""}</div></article>`;
  }).join(""):'<p class="panel">No quizzes match these filters. Try changing your search or filters.</p>';
}
function parseQuizTopics(value){
  return [...new Map(String(value||"").split(",").map(topic=>topic.trim().slice(0,40)).filter(Boolean)
    .map(topic=>[topic.toLocaleLowerCase(),topic])).values()].slice(0,12);
}
function parseQuizQuestionTopicMappings(value,topics){
  const allowedTopics=new Map(topics.map(topic=>[topic.toLocaleLowerCase(),topic]));
  const seen=new Set(),mappings=[];
  for(const [index,line] of String(value||"").split(/\r?\n/).entries()){
    const text=line.trim();if(!text)continue;
    const separator=text.lastIndexOf("|");
    if(separator<1||separator===text.length-1)throw new Error(`Mapping line ${index+1} must use: exact question text | topic.`);
    const questionText=text.slice(0,separator).trim(),topicText=text.slice(separator+1).trim();
    if(questionText.length>1000)throw new Error(`Question on mapping line ${index+1} exceeds 1000 characters.`);
    const topic=allowedTopics.get(topicText.toLocaleLowerCase());
    if(!topic)throw new Error(`Topic on mapping line ${index+1} must match one of the quiz topics above.`);
    const normalized=questionText.toLocaleLowerCase();
    if(seen.has(normalized))throw new Error(`Question on mapping line ${index+1} is mapped more than once.`);
    seen.add(normalized);mappings.push({question_text:questionText,topic});
  }
  if(mappings.length>500)throw new Error("A quiz can have at most 500 question-topic mappings.");
  return mappings;
}
async function loadAdminQuestionTopics(quizId){
  const requestId=++adminQuestionTopicLoadId;
  const quizKey=String(quizId);
  $("admin-quiz-question-topics").value="";
  const {data,error}=await db.rpc("admin_list_quiz_question_topics",{p_quiz_id:Number(quizId)});
  if(requestId!==adminQuestionTopicLoadId||$("admin-quiz-id").value!==quizKey)return;
  if(error){
    console.error("Could not load question-topic mappings.",error);
    message("admin-quiz-message",`Question-topic mappings could not be loaded: ${error.message}`,true);return;
  }
  $("admin-quiz-question-topics").value=(Array.isArray(data)?data:[])
    .map(item=>`${String(item.question_text||"").replace(/\r?\n/g," ")} | ${item.topic||""}`).join("\n");
}
["quiz-course-filter","quiz-topic-filter","quiz-difficulty-filter","quiz-favorites-only"].forEach(id=>$(id).addEventListener("change",renderQuizzes));
$("quiz-search").addEventListener("input",renderQuizzes);
document.querySelectorAll("[data-quiz-category]").forEach(button=>button.addEventListener("click",()=>{
  activeQuizCategory=button.dataset.quizCategory;
  document.querySelectorAll("[data-quiz-category]").forEach(tab=>{
    const active=tab===button;tab.classList.toggle("active",active);tab.setAttribute("aria-selected",String(active));
  });
  if(activeQuizCategory==="mock-exams")$("quiz-favorites-only").checked=false;
  $("quiz-favorites-only").closest("label").classList.toggle("hidden",activeQuizCategory==="mock-exams");
  renderQuizzes();
  if(activeQuizCategory==="completed"&&currentUser){
    $("quiz-results-status").textContent="Refreshing completed quiz records…";
    void loadAttempts();
  }
  animateTabPanel($("quiz-list"));
}));
$("quiz-list").addEventListener("click",event=>{
  if(event.target.closest("[data-quiz-progress]"))showPage("progress");
});
async function unlockQuiz(quizId){
  if(!currentUser||currentProfileRole==="guest")return;
  const quiz=quizzes.find(item=>String(item.id)==String(quizId));
  if(!quiz)return;
  const button=[...document.querySelectorAll("[data-unlock-quiz]")].find(item=>item.dataset.unlockQuiz===String(quizId));
  if(button)button.disabled=true;
  let result;
  try{result=await db.rpc("unlock_quiz",{p_quiz_id:Number(quizId)})}
  catch(error){message("quiz-results-status","Could not unlock quiz: "+error.message,true);return}
  finally{if(button)button.disabled=false}
  const {data,error}=result;
  if(error){message("quiz-results-status",error.message,true);return}
  if(!data||data.unlocked!==true){message("quiz-results-status","The server did not confirm the quiz unlock.",true);return}
  unlockedQuizIds.add(String(quizId));
  void saveOfflineSnapshot("unlocked-quizzes",[...unlockedQuizIds],currentUser.id)
    .catch(cacheError=>console.warn("Could not save quiz access for offline viewing.",cacheError));
  if(data.charged===true)syncGemBalance(data.gems,Math.max(0,currentProfileGems-QUIZ_UNLOCK_GEM_COST));
  message("quiz-results-status",data.charged===true?"Quiz unlocked for 10 Gems.":"Quiz was already unlocked.");
  renderQuizzes();renderGemsShop();
}
$("quiz-list").addEventListener("click",event=>{
  const unlock=event.target.closest("[data-unlock-quiz]");
  if(unlock){void unlockQuiz(unlock.dataset.unlockQuiz);return}
  const button=event.target.closest("[data-favorite-quiz]");
  if(!button)return;
  const id=button.dataset.favoriteQuiz,current=new Set(userPreferences.quizFavorites||[]);
  if(current.has(id))current.delete(id);else current.add(id);
  const save=savePersonalPreferences({quizFavorites:[...current]},"quiz-preference-status","Quiz favorites synced to your account.");
  renderQuizzes();void save;
});
function renderDriveSearchResults(){
  const results=$("drive-search-results");
  if(!driveFilesLoaded){results.textContent="";return}
  const query=$("drive-document-search").value.trim().toLocaleLowerCase();
  const matching=driveFiles.filter(file=>file.name.toLocaleLowerCase().includes(query));
  $("drive-search-status").textContent=matching.length
    ?`${matching.length} document${matching.length===1?"":"s"} found.`
    :"No documents found.";
  if(!matching.length){results.innerHTML='<p class="muted drive-empty-state">No documents found. Try another search.</p>';return}
  const categories=new Map();
  matching.forEach(file=>{
    const category=file.category||"Shared folder";
    if(!categories.has(category))categories.set(category,[]);
    categories.get(category).push(file);
  });
  results.innerHTML=[...categories].map(([category,files])=>`<details class="drive-document-category">
    <summary><strong>${esc(category)}</strong><span>${files.length} document${files.length===1?"":"s"}</span></summary>
    <div class="drive-category-files">${files.map(file=>`<button class="drive-file-result" type="button" data-drive-file-id="${esc(file.id)}" data-drive-file-name="${esc(file.name)}">
      <span class="drive-file-icon" aria-hidden="true">▤</span><span class="drive-file-copy"><strong>${esc(file.name)}</strong><small>${esc(file.mimeType||"Google Drive file")}</small></span><span class="drive-file-open">Preview</span>
    </button>`).join("")}</div>
  </details>`).join("");
}
async function fetchDriveFolderEntries(folderId,requestId,apiKey){
  const escapedFolderId=folderId.replace(/\\/g,"\\\\").replace(/'/g,"\\'");
  const query=`'${escapedFolderId}' in parents and trashed = false`;
  const files=[];
  let pageToken="";
  const seenPageTokens=new Set();
  do{
    const url=new URL("https://www.googleapis.com/drive/v3/files");
    url.searchParams.set("key",apiKey);
    url.searchParams.set("q",query);
    url.searchParams.set("fields","nextPageToken,files(id,name,mimeType)");
    url.searchParams.set("pageSize","1000");
    url.searchParams.set("orderBy","name");
    url.searchParams.set("includeItemsFromAllDrives","true");
    url.searchParams.set("supportsAllDrives","true");
    if(pageToken)url.searchParams.set("pageToken",pageToken);
    const response=await fetch(url);
    const payload=await response.json();
    if(!response.ok)throw new Error(payload.error&&payload.error.message||`Google Drive returned HTTP ${response.status}.`);
    if(!Array.isArray(payload.files))throw new Error("Google Drive returned an unexpected file list.");
    files.push(...payload.files.filter(file=>file&&typeof file.id==="string"&&typeof file.name==="string"));
    pageToken=payload.nextPageToken||"";
    if(pageToken&&seenPageTokens.has(pageToken))throw new Error("Google Drive returned a repeated page token.");
    if(pageToken)seenPageTokens.add(pageToken);
  }while(pageToken);
  return requestId===driveRequestId?files:[];
}
async function loadDriveFiles(force=false){
  if(isOfflineMode()){
    driveFiles=[];driveFilesLoaded=false;
    $("drive-search-error").textContent="Google Drive is unavailable offline. Other study-library items saved on this device may still open.";
    $("drive-search-error").classList.remove("hidden");$("drive-search-retry").classList.add("hidden");
    $("drive-search-status").textContent="Connect to the internet to browse Google Drive.";
    $("drive-search-results").textContent="";
    return;
  }
  if(driveFilesLoaded&&!force){renderDriveSearchResults();return}
  const errorBox=$("drive-search-error"),retry=$("drive-search-retry");
  const apiKey=GOOGLE_DRIVE_API_KEY.trim(),folderId=GOOGLE_DRIVE_FOLDER_ID.trim();
  if(!apiKey||apiKey.startsWith("YOUR_")||!folderId||folderId.startsWith("YOUR_")){
    errorBox.textContent="Google Drive search is not configured yet. Add your API key and public folder ID to GOOGLE_DRIVE_API_KEY and GOOGLE_DRIVE_FOLDER_ID at the top of app.js, then reload this page.";
    errorBox.classList.remove("hidden");retry.classList.add("hidden");
    $("drive-search-status").textContent="Waiting for Google Drive configuration.";
    $("drive-search-results").textContent="";
    return;
  }
  const requestId=++driveRequestId;
  errorBox.classList.add("hidden");retry.classList.add("hidden");
  $("drive-search-status").innerHTML='<span class="refresh-spinner" aria-hidden="true"></span>Loading documents from Google Drive…';
  $("drive-search-results").textContent="";
  retry.disabled=true;
  try{
    const rootEntries=await fetchDriveFolderEntries(folderId,requestId,apiKey);
    if(requestId!==driveRequestId)return;
    const folderMimeType="application/vnd.google-apps.folder";
    const rootFiles=rootEntries.filter(file=>file.mimeType!==folderMimeType)
      .map(file=>({...file,category:"Shared folder"}));
    const rootFolders=rootEntries.filter(file=>file.mimeType===folderMimeType);
    const visitedFolders=new Set([folderId]);
    async function collectFolderDocuments(folder,path,depth){
      if(visitedFolders.has(folder.id))return [];
      visitedFolders.add(folder.id);
      const entries=await fetchDriveFolderEntries(folder.id,requestId,apiKey);
      const category=path.join(" / ");
      const documents=entries.filter(file=>file.mimeType!==folderMimeType)
        .map(file=>({...file,category}));
      if(depth>=3)return documents;
      const nested=entries.filter(file=>file.mimeType===folderMimeType);
      const nestedDocuments=await Promise.all(nested.map(child=>collectFolderDocuments(child,[...path,child.name],depth+1)));
      return [...documents,...nestedDocuments.flat()];
    }
    const folderDocuments=await Promise.all(rootFolders.map(folder=>collectFolderDocuments(folder,[folder.name],1)));
    if(requestId!==driveRequestId)return;
    driveFiles=[...rootFiles,...folderDocuments.flat()];driveFilesLoaded=true;
    $("drive-search-status").textContent=`Loaded ${driveFiles.length} documents from the shared folder, grouped by Drive folder.`;
    renderDriveSearchResults();
  }catch(error){
    if(requestId!==driveRequestId)return;
    console.error("Could not load Google Drive files.",error);
    errorBox.textContent=`Google Drive documents could not be loaded: ${error.message} Check that the Drive API is enabled, your API key is valid, and the folder is shared so anyone with the link can view it.`;
    errorBox.classList.remove("hidden");retry.classList.remove("hidden");
    $("drive-search-status").textContent="Document search is unavailable until the folder can be loaded.";
  }finally{
    if(requestId===driveRequestId)retry.disabled=false;
  }
}
function openDrivePreview(fileId,fileName){
  if(isOfflineMode()){
    $("drive-search-status").textContent="Google Drive is unavailable offline. Connect to the internet to preview this document.";
    return;
  }
  const encodedId=encodeURIComponent(fileId);
  $("drive-preview-title").textContent=fileName;
  $("drive-preview-frame").src=`https://drive.google.com/file/d/${encodedId}/preview`;
  $("drive-download-link").href=`https://drive.google.com/uc?export=download&id=${encodedId}`;
  $("drive-viewer").classList.remove("hidden");
  $("drive-viewer").scrollIntoView({behavior:userPreferences.reduceMotion?"auto":"smooth",block:"start"});
}
$("drive-document-search").addEventListener("input",renderDriveSearchResults);
$("drive-search-results").addEventListener("click",event=>{
  const button=event.target.closest("[data-drive-file-id]");
  if(button)openDrivePreview(button.dataset.driveFileId,button.dataset.driveFileName);
});
$("drive-preview-close").addEventListener("click",()=>{
  $("drive-preview-frame").src="";$("drive-viewer").classList.add("hidden");
});
$("drive-search-retry").addEventListener("click",()=>void loadDriveFiles(true));
async function getResourceLink(resource){
  if(isOfflineMode()){
    if(!resource.storage_path)return {url:null,error:"This linked resource needs an internet connection."};
    const snapshot=await loadOfflineSnapshot(`resource-file-${resource.id}`);
    if(snapshot?.value instanceof Blob)return {url:URL.createObjectURL(snapshot.value),error:null,cachedOffline:true};
    return {url:null,error:"This document has not been saved for offline use yet."};
  }
  if(!resource.storage_path)return {url:resource.url,error:null};
  const cached=resourceLinkCache.get(resource.storage_path);
  if(cached&&cached.expiresAt>Date.now())return {url:cached.url,error:null};
  const {data,error}=await db.storage.from(DOCUMENT_BUCKET).createSignedUrl(resource.storage_path,3600);
  if(error){console.error(error);return {url:null,error:error.message}}
  const result={url:data.signedUrl,error:null};resourceLinkCache.set(resource.storage_path,{url:result.url,expiresAt:Date.now()+55*60*1000});
  return result;
}
async function renderResources(){
  const requestId=++resourceRenderId,c=$("resource-course-filter").value||"all",t=activeResourceTab;
  const drivePanel=$("resource-drive-panel");
  drivePanel.classList.toggle("hidden",t!=="textbook");
  $("resource-list").setAttribute("aria-labelledby",`resource-tab-${t==="note"?"notes":t==="video"?"videos":t==="textbook"?"textbooks":"other"}`);
  const rows=resources.filter(r=>(c==="all"||r.course===c)&&(t==="all"||r.resource_type===t));
  $("resource-list").setAttribute("aria-busy","true");$("resource-list").innerHTML=loadingMessage("Loading study materials…");
  const entries=await Promise.all(rows.map(async resource=>{
    try{const link=await getResourceLink(resource);return {resource,...link}}
    catch(error){console.error("Could not load a study resource.",error);return {resource,url:null,error:error.message}}
  }));
  if(requestId!==resourceRenderId)return;
  const visibleCourses=c==="all"?COURSES:[c];
  const card=entry=>{
    const r=entry.resource,validLink=entry.url&&(safeUrl(entry.url)||entry.cachedOffline===true);
    const typeLabel=r.resource_type==="note"?"Notes":r.resource_type==="textbook"?"Textbook / reference":r.resource_type==="video"?"Video":"Other resource";
    const link=validLink?`<a class="button button-outline" href="${esc(entry.url)}" target="_blank" rel="noopener noreferrer" data-recent-kind="resource" data-recent-id="${esc(r.id)}"${r.storage_path?` data-cache-resource="${esc(r.id)}"`:""}>${r.storage_path?(entry.cachedOffline?"Open saved document ↗":"Download document ↗"):r.resource_type==="video"?"Watch video ↗":"Open resource ↗"}</a>`:`<p class="message ${isOfflineMode()?"":"error"}">${esc(entry.error||"Invalid resource URL")}</p>`;
    return `<details class="content-card resource-card"><summary><span class="tag">${esc(r.course)} • ${esc(typeLabel)}</span><h4>${esc(r.title)}</h4></summary><div class="resource-card-content"><p>${esc(r.description||"")}</p><div class="resource-card-actions">${link}</div></div></details>`;
  };
  $("resource-list").innerHTML=visibleCourses.map(course=>{
    const courseRows=entries.filter(entry=>entry.resource.course===course);
    const groups=[
      ["note","Notes &amp; documents","No notes or documents yet.","note"],
      ["textbook","Textbooks &amp; references","No textbooks or references yet.","textbook"],
      ["video","Videos","No videos yet.","video"],
      ["other","Other resources","No other resources yet.","resource"]
    ];
    return `<section class="course-resource-section"><h2>${esc(course)}</h2><div class="course-resource-columns">
      ${groups.filter(([type])=>type===t).map(([type,heading,empty,countLabel])=>{
        const matching=courseRows.filter(entry=>entry.resource.resource_type===type);
        return `<div class="resource-group"><h3>${heading}</h3><p class="resource-group-count">${matching.length} ${countLabel}${matching.length===1?"":"s"}</p><div class="resource-group-cards">${matching.length?matching.map(card).join(""):`<p class="muted">${empty}</p>`}</div></div>`;
      }).join("")}
    </div></section>`;
  }).join("");
  $("resource-list").removeAttribute("aria-busy");
}
$("resource-list").addEventListener("click",event=>{
  const link=event.target.closest("[data-cache-resource]");
  if(!link||isOfflineMode()||!currentUser)return;
  const resourceId=link.dataset.cacheResource,userId=currentUser.id;
  void window.fetch(link.href,{cache:"no-store"}).then(response=>{
    if(!response.ok)throw new Error(`Document download returned HTTP ${response.status}.`);
    return response.blob();
  }).then(blob=>{
    if(blob.size>25*1024*1024)throw new Error("This document is too large to save for offline use.");
    return saveOfflineSnapshot(`resource-file-${resourceId}`,blob,userId);
  }).catch(error=>console.warn("Could not save this study document for offline use.",error));
});
$("resource-course-filter").onchange=renderResources;
document.querySelectorAll("[data-resource-tab]").forEach(button=>button.addEventListener("click",()=>{
  activeResourceTab=button.dataset.resourceTab;
  document.querySelectorAll("[data-resource-tab]").forEach(tab=>{
    const active=tab===button;tab.classList.toggle("active",active);tab.setAttribute("aria-selected",String(active));
  });
  void renderResources().then(()=>animateTabPanel($("resource-list")));
  if(activeResourceTab==="textbook")void loadDriveFiles();
}));

$("study-task-form").addEventListener("submit",event=>{
  event.preventDefault();
  const title=$("study-task-title").value.trim();
  if(!title)return;
  if(studyTasks.length>=50){message("study-task-status","You can keep up to 50 study tasks. Remove or clear completed tasks to add another.",true);return}
  const dueDate=$("study-task-due-date").value;
  const nextTasks=[...studyTasks,{id:`${Date.now()}-${Math.random().toString(36).slice(2,8)}`,title,dueDate,completed:false}];
  if(saveStudyTasks(nextTasks)){completeOnboardingStep("task");$("study-task-form").reset();$("study-task-title").focus()}
});
$("exam-study-plan-form").addEventListener("submit",event=>{
  event.preventDefault();
  generateExamStudyTasks($("exam-study-plan-exam").value,Number($("exam-study-plan-hours").value));
});
$("student-feedback-form").addEventListener("submit",async event=>{
  event.preventDefault();
  if(!currentUser){message("student-feedback-status","Sign in before sending feedback.",true);return}
  const submit=$("student-feedback-submit"),category=$("student-feedback-category").value,feedback=$("student-feedback-message").value.trim();
  if(feedback.length<10||feedback.length>1500){message("student-feedback-status","Feedback must be between 10 and 1,500 characters.",true);return}
  submit.disabled=true;submit.setAttribute("aria-busy","true");
  try{
    const {error}=await db.from("student_feedback").insert({user_id:currentUser.id,category,message:feedback});
    if(error)throw error;
    $("student-feedback-form").reset();
    message("student-feedback-status","Thanks — your feedback was sent to the study hub administrators.");
  }catch(error){
    console.error("Could not submit student feedback.",error);
    message("student-feedback-status",`Could not send feedback: ${error.message}`,true);
  }finally{submit.disabled=false;submit.removeAttribute("aria-busy")}
});
$("study-task-list").addEventListener("change",event=>{
  const checkbox=event.target.closest("[data-study-task-toggle]");
  if(!checkbox)return;
  const nextTasks=studyTasks.map(task=>task.id===checkbox.dataset.studyTaskToggle?{...task,completed:checkbox.checked}:task);
  if(!saveStudyTasks(nextTasks))checkbox.checked=!checkbox.checked;
});
$("study-task-list").addEventListener("click",event=>{
  const button=event.target.closest("[data-study-task-remove]");
  if(!button)return;
  saveStudyTasks(studyTasks.filter(task=>task.id!==button.dataset.studyTaskRemove));
});
$("study-task-clear-completed").addEventListener("click",()=>{
  saveStudyTasks(studyTasks.filter(task=>!task.completed));
});
$("study-goal-form").addEventListener("submit",async event=>{
  event.preventDefault();
  const goal=Number($("weekly-quiz-goal").value);
  if(!Number.isInteger(goal)||goal<1||goal>20){message("study-goal-save-status","Choose a weekly target between 1 and 20 quizzes.",true);return}
  const submit=$("study-goal-form").querySelector('[type="submit"]');
  submit.disabled=true;
  await savePersonalPreferences({weeklyQuizGoal:goal},"study-goal-save-status","Weekly quiz goal saved to your account.");
  renderWeeklyQuizGoal();submit.disabled=false;
});
$("page-progress").addEventListener("click",event=>{
  const quizzesButton=event.target.closest("[data-focus-quizzes]"),resourcesButton=event.target.closest("[data-focus-resources]");
  if(quizzesButton){
    $("quiz-course-filter").value=quizzesButton.dataset.focusQuizzes;showPage("quizzes");return;
  }
  if(resourcesButton){
    $("resource-course-filter").value=resourcesButton.dataset.focusResources;showPage("resources");
  }
});
$("export-progress-csv").addEventListener("click",downloadProgressCsv);
$("print-progress-report").addEventListener("click",printProgressReport);
$("score-form").addEventListener("submit",async e=>{
  e.preventDefault();const score=Number($("score-earned").value),total=Number($("score-total").value);
  if(total<=0||score<0||score>total){message("score-message","Enter a valid score; earned marks cannot exceed total marks.",true);return}
  const {error}=await db.from("quiz_attempts").insert({user_id:currentUser.id,course:$("score-course").value,quiz_title:$("score-title").value.trim(),score,total_marks:total,is_verified:false,source:"manual"});
  if(error){message("score-message",error.message,true);return}
  $("score-form").reset();message("score-message","Saved to your private record. This manually entered score is not included in official rankings.");await loadAttempts();
});
async function loadAttempts(){
  if(!currentUser)return;
  const userId=currentUser.id;
  if(isOfflineMode()){
    try{
      const snapshot=await loadOfflineSnapshot("attempts",userId);
      if(currentUser?.id!==userId)return;
      attempts=Array.isArray(snapshot?.value)?snapshot.value:[];
      showOfflineSnapshotAge(snapshot);
      renderPersonalStats();renderQuizzes();
      if(!snapshot)message("quiz-results-status","No saved results are available offline yet. Connect once to load your progress.",true);
    }catch(error){console.error("Could not restore saved quiz results.",error);message("quiz-results-status",`Saved quiz results could not be opened: ${error.message}`,true)}
    return;
  }
  const {data,error}=await db.from("quiz_attempts").select("*").eq("user_id",userId).order("created_at",{ascending:false});
  if(error){
    console.error("Could not load quiz attempts.",error);
    if(isOfflineMode()){
      try{
        const snapshot=await loadOfflineSnapshot("attempts",userId);
        if(currentUser?.id!==userId)return;
        if(snapshot){attempts=Array.isArray(snapshot.value)?snapshot.value:[];showOfflineSnapshotAge(snapshot);renderPersonalStats();renderQuizzes();return}
      }catch(cacheError){console.error("Could not restore saved quiz results.",cacheError)}
    }
    if(activeQuizCategory==="completed")message("quiz-results-status",`Could not refresh completed quizzes: ${error.message}`,true);
    return;
  }
  if(currentUser?.id!==userId)return;
  void saveOfflineSnapshot("attempts",data||[],userId).catch(cacheError=>console.warn("Could not save quiz results for offline viewing.",cacheError));
  attempts=data||[];renderPersonalStats();renderQuizzes();
  if(currentProfileRole==="guest"){$("topic-analytics-list").innerHTML='<p class="muted">Topic analytics are available to member accounts.</p>';message("topic-analytics-status","")}
  else void loadTopicAnalytics();
  try{await syncUnlockedAchievements()}
  catch(syncError){console.warn("Could not sync achievement progress.",syncError)}
}
function renderPersonalStats(){
  const n=attempts.length,avg=n?attempts.reduce((s,a)=>s+100*Number(a.score)/Number(a.total_marks),0)/n:0;
  const verified=attempts.filter(a=>a.is_verified).length;
  renderProfileMetrics();
  $("stats-grid").innerHTML=`<div class="stat"><strong data-count-up="${n}">${n}</strong><span>Personal quizzes recorded</span></div><div class="stat"><strong data-count-up="${avg.toFixed(1)}" data-count-decimals="1" data-count-suffix="%">${avg.toFixed(1)}%</strong><span>Personal average</span></div><div class="stat"><strong data-count-up="${verified}">${verified}</strong><span>Verified scores</span></div><div class="stat" data-member-only><strong id="website-usage-total">${esc(formatDuration(loadWebsiteUsage()))}</strong><span>Time on this device</span></div>`;
  $("stats-grid").querySelectorAll("[data-count-up]").forEach(item=>animateCountUp(item,item.dataset.countUp,Number(item.dataset.countDecimals)||0,item.dataset.countSuffix||""));
  $("results-body").innerHTML=n?attempts.map(a=>{
    const answerSummary=Array.isArray(a.answer_summary)?a.answer_summary:[];
    const paidReview=a.summary_unlocked===true;
    const review=currentProfileRole==="guest"
      ?'<span class="muted">Answer reviews are unavailable in guest access.</span>'
      :answerSummary.length
      ?paidReview?`<details class="answer-review"><summary>Review answers (${answerSummary.length})</summary><ol>${answerSummary.map(item=>{
      const result=quizAnswerResult(item),status=`<span class="answer-result answer-${result.kind}">${result.label}</span>`;
      const points=result.kind!=="pending"?`<p><strong>Points:</strong> ${esc(item.points_awarded)} / ${esc(item.points_possible)}</p>`:"";
      const correctAnswers=Array.isArray(item.correct_answers)?item.correct_answers.filter(answer=>typeof answer==="string"):[];
      const correctAnswer=correctAnswers.length?`<p><strong>Correct answer${correctAnswers.length===1?"":"s"}:</strong> ${correctAnswers.map(esc).join(", ")}</p>`:"";
      return `<li><h4>${esc(item.question)} ${status}</h4><p><strong>Your answer:</strong> ${esc(item.answer)}</p>${correctAnswer}${points}${item.feedback?`<p><strong>Feedback:</strong> ${esc(item.feedback)}</p>`:""}</li>`;
    }).join("")}</ol></details>`:`<button class="button button-outline" type="button" data-unlock-summary="${esc(a.id)}" ${currentProfileRole==="guest"?"disabled":""}>Unlock Answer Review · 15 Gems</button>`
      :'<span class="muted">Not provided</span>';
    return `<tr><td>${esc(formatDate(a.created_at))}</td><td>${esc(a.course)}</td><td>${esc(a.quiz_title)}</td><td>${Number(a.score)} / ${Number(a.total_marks)} (${(100*Number(a.score)/Number(a.total_marks)).toFixed(1)}%)</td><td><span class="status-pill ${a.is_verified?"status-published":"status-draft"}">${a.is_verified?"Verified":"Private / unverified"}</span></td><td>${review}</td></tr>`;
  }).join(""):'<tr><td colspan="6">No results recorded yet.</td></tr>';
  renderStudyStreak();renderChart();renderAchievements();renderWeeklyQuizGoal();renderCourseFocus();renderExamReadiness();
}
function quizAnswerResult(item){
  if(!String(item.answer??"").trim())return {label:"Unanswered",kind:"unanswered"};
  if(!Number.isFinite(item.points_awarded)||!Number.isFinite(item.points_possible)||item.points_possible<=0)return {label:"Result unavailable",kind:"pending"};
  if(item.points_awarded>=item.points_possible)return {label:"Correct",kind:"correct"};
  if(item.points_awarded<=0)return {label:"Incorrect",kind:"incorrect"};
  return {label:"Partially correct",kind:"partial"};
}
async function unlockAnswerSummary(attemptId){
  if(!currentUser||currentProfileRole==="guest")return;
  const button=[...document.querySelectorAll("[data-unlock-summary]")].find(item=>item.dataset.unlockSummary===String(attemptId));
  if(button?.disabled)return;
  if(button)button.disabled=true;
  const {data,error}=await db.rpc("unlock_answer_summary",{p_attempt_id:attemptId});
  if(error){if(button)button.disabled=false;message("progress-export-status",error.message,true);return}
  if(!data||data.unlocked!==true||!Number.isFinite(Number(data.gems))){
    if(button)button.disabled=false;
    message("progress-export-status","The answer review purchase could not be confirmed. Please refresh your results before trying again.",true);
    return;
  }
  const attempt=attempts.find(item=>String(item.id)===String(attemptId));
  if(attempt)attempt.summary_unlocked=true;
  syncGemBalance(data.gems);
  renderPersonalStats();
  message("progress-export-status",data.charged?"Answer review unlocked.":"Answer review was already unlocked; no Gems were charged.");
  renderGemsShop();
  void loadAttempts();
}
$("results-body").addEventListener("click",event=>{
  const button=event.target.closest("[data-unlock-summary]");
  if(button)void unlockAnswerSummary(button.dataset.unlockSummary);
});
function renderWeeklyQuizGoal(){
  const goal=userPreferences.weeklyQuizGoal||3,cutoff=Date.now()-7*DAY_MILLISECONDS;
  const count=attempts.filter(attempt=>Number.isFinite(new Date(attempt.created_at).getTime())&&new Date(attempt.created_at).getTime()>=cutoff).length;
  const progress=Math.min(100,100*count/goal),track=document.querySelector(".study-goal-track");
  $("weekly-quiz-goal").value=String(goal);
  $("study-goal-summary").textContent=`${count} of ${goal} quiz${goal===1?"":"zes"} recorded in the last 7 days.`;
  $("study-goal-status").textContent=count>=goal?"Weekly target reached. Keep up the good work.":`${goal-count} more quiz${goal-count===1?"":"zes"} to reach your target.`;
  track.setAttribute("aria-valuemax",String(goal));track.setAttribute("aria-valuenow",String(Math.min(count,goal)));
  $("study-goal-fill").style.setProperty("--progress",String(progress/100));
}
function renderCourseFocus(){
  const courseStats=COURSES.map(course=>{
    const rows=attempts.filter(attempt=>attempt.course===course&&Number(attempt.total_marks)>0);
    return {course,count:rows.length,average:rows.length?rows.reduce((sum,attempt)=>sum+100*Number(attempt.score)/Number(attempt.total_marks),0)/rows.length:0};
  }).filter(item=>item.count).sort((a,b)=>a.average-b.average||b.count-a.count);
  const list=$("course-focus-list"),actions=$("course-focus-actions");
  if(!courseStats.length){
    $("course-focus-summary").textContent="Record a quiz result to see which course could use more practice.";
    list.innerHTML='<p class="muted">No course results to compare yet.</p>';actions.classList.add("hidden");return;
  }
  const focus=courseStats[0];
  $("course-focus-summary").textContent=focus.average<70
    ?`${focus.course} is currently your lowest-scoring course at ${focus.average.toFixed(1)}%.`
    :`${focus.course} is your lowest-scoring course at ${focus.average.toFixed(1)}%. Keep practising to maintain your progress.`;
  list.innerHTML=courseStats.map(item=>{
    const progress=Math.max(0,Math.min(100,item.average));
    return `<div class="course-focus-row"><div><strong>${esc(item.course)}</strong><span>${item.average.toFixed(1)}% average · ${item.count} result${item.count===1?"":"s"}</span></div><div class="course-focus-track" role="progressbar" aria-label="${esc(item.course)} average score" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${item.average.toFixed(1)}"><span style="--progress:${progress/100}"></span></div></div>`;
  }).join("");
  actions.innerHTML=`${featureEnabled("quizzes")?`<button class="button button-primary" type="button" data-focus-quizzes="${esc(focus.course)}">Practice ${esc(focus.course)} quizzes</button>`:""}${featureEnabled("resources")?`<button class="button button-outline" type="button" data-focus-resources="${esc(focus.course)}">Review ${esc(focus.course)} resources</button>`:""}`;
  actions.classList.toggle("hidden",!actions.childElementCount);
}
function renderExamReadiness(){
  const list=$("exam-readiness-list");if(!list)return;
  if(currentProfileRole==="guest"){list.innerHTML='<p class="muted">Exam readiness estimates are available to member accounts.</p>';return}
  if(!scheduleDataLoaded){list.innerHTML=`<p class="muted">${esc(scheduleLoadError||"Upcoming exams could not be loaded.")}</p>`;return}
  const upcoming=mbExams.filter(exam=>Number.isFinite(Date.parse(exam.ends_at))&&Date.parse(exam.ends_at)>=Date.now())
    .sort((a,b)=>Date.parse(a.starts_at)-Date.parse(b.starts_at)).slice(0,5);
  if(!upcoming.length){list.innerHTML='<p class="muted">No upcoming administrator-set exams to compare yet.</p>';return}
  list.innerHTML=upcoming.map(exam=>{
    const recent=attempts.filter(attempt=>attempt.course===exam.course&&Number(attempt.total_marks)>0&&Number.isFinite(Date.parse(attempt.created_at)))
      .sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at)).slice(0,5);
    if(!recent.length)return `<article class="exam-readiness-item"><div><span class="tag">${esc(exam.course)}</span><h3>${esc(exam.exam_name)}</h3><p>${esc(formatDateTime(exam.starts_at))} · ${esc(examCountdown(exam.starts_at))}</p></div><p class="muted">No quiz results for this course yet.</p></article>`;
    const average=recent.reduce((sum,attempt)=>sum+100*Number(attempt.score)/Number(attempt.total_marks),0)/recent.length;
    const status=average>=70?"At or above the 70% benchmark":"Below the 70% benchmark";
    const progress=Math.max(0,Math.min(100,average));
    return `<article class="exam-readiness-item"><div><span class="tag">${esc(exam.course)}</span><h3>${esc(exam.exam_name)}</h3><p>${esc(formatDateTime(exam.starts_at))} · ${esc(examCountdown(exam.starts_at))}</p></div><div class="exam-readiness-score"><strong>${average.toFixed(1)}%</strong><span>${status} · ${recent.length} recent result${recent.length===1?"":"s"}</span><div class="course-focus-track" role="progressbar" aria-label="${esc(exam.course)} recent quiz average" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${average.toFixed(1)}"><span style="--progress:${progress/100}"></span></div></div></article>`;
  }).join("");
}
async function loadTopicAnalytics(){
  if(!currentUser||currentProfileRole==="guest")return;
  const userId=currentUser.id;
  const {data,error}=await db.rpc("get_my_topic_scores");
  if(currentUser?.id!==userId)return;
  if(error){
    console.error("Could not load topic analytics.",error);
    $("topic-analytics-list").innerHTML='<p class="muted">Topic results are unavailable.</p>';
    message("topic-analytics-status",`Could not load topic results: ${error.message}. Apply migration 13 to enable question-level topic analytics.`,true);return;
  }
  const rows=Array.isArray(data)?data:[];
  if(!rows.length){
    $("topic-analytics-list").innerHTML='<p class="muted">No tagged question results yet. Ask an administrator to map quiz questions to topics, then complete a quiz with marked answers.</p>';
    message("topic-analytics-status","Only scored, tagged questions are included.");return;
  }
  const byCourse=new Map();
  rows.forEach(row=>{
    if(!byCourse.has(row.course))byCourse.set(row.course,[]);
    byCourse.get(row.course).push(row);
  });
  $("topic-analytics-list").innerHTML=[...byCourse.entries()].map(([course,topics])=>`
    <section class="topic-analytics-course"><h3>${esc(course)}</h3>${topics.sort((a,b)=>Number(a.average)-Number(b.average)).map(row=>{
      const score=Math.max(0,Math.min(100,Number(row.average)||0));
      return `<div class="topic-analytics-row"><div><strong>${esc(row.topic)}</strong><span>${score.toFixed(1)}% · ${Number(row.questions_answered)||0} question${Number(row.questions_answered)===1?"":"s"}</span></div><div class="course-focus-track" role="progressbar" aria-label="${esc(course)} ${esc(row.topic)} average" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${score.toFixed(1)}"><span style="--progress:${score/100}"></span></div></div>`;
    }).join("")}</section>`).join("");
  message("topic-analytics-status","Averages are weighted by points possible across your tagged, marked questions.");
}
function csvCell(value){
  const text=String(value??""),safe=/^[\t\r\n ]*[=+\-@]/.test(text)?`'${text}`:text;
  return `"${safe.replace(/"/g,'""')}"`;
}
function downloadProgressCsv(){
  const overallAverage=attempts.length?attempts.reduce((sum,attempt)=>sum+100*Number(attempt.score)/Number(attempt.total_marks),0)/attempts.length:0;
  const rows=[
    ["METROS Study Hub progress report"],
    ["Student",$("home-display-name").textContent],
    ["Generated",formatDateTime(new Date())],
    ["Recorded quizzes",attempts.length],
    ["Overall average",`${overallAverage.toFixed(1)}%`],
    ["Weekly target",`${attempts.filter(attempt=>new Date(attempt.created_at).getTime()>=Date.now()-7*DAY_MILLISECONDS).length} / ${userPreferences.weeklyQuizGoal} quizzes`],
    [],
    ["Date","Course","Quiz","Score","Total marks","Percentage","Verification","Question review"]
  ];
  attempts.forEach(attempt=>{
    const answers=Array.isArray(attempt.answer_summary)?attempt.answer_summary.map(item=>
      `${item.question}: ${quizAnswerResult(item).label}; Your answer: ${item.answer}${Array.isArray(item.correct_answers)&&item.correct_answers.length?`; Correct answer: ${item.correct_answers.join(", ")}`:""}${Number.isFinite(item.points_awarded)&&Number.isFinite(item.points_possible)?` (${item.points_awarded}/${item.points_possible} points)`:""}${item.feedback?` (Feedback: ${item.feedback})`:""}`
    ).join(" | "):"";
    rows.push([
      formatDateTime(attempt.created_at),attempt.course,attempt.quiz_title,attempt.score,attempt.total_marks,
      `${(100*Number(attempt.score)/Number(attempt.total_marks)).toFixed(1)}%`,
      attempt.is_verified?"Verified":"Private / unverified",answers
    ]);
  });
  try{
    const blob=new Blob(["\uFEFF"+rows.map(row=>row.map(csvCell).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"});
    const url=URL.createObjectURL(blob),link=document.createElement("a");
    link.href=url;link.download=`metros-progress-${localDateKey()}.csv`;document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    message("progress-export-status","Your progress report was downloaded.");
  }catch(error){
    console.error("Could not export the progress report.",error);
    message("progress-export-status","Could not download the report: "+error.message,true);
  }
}
function printProgressReport(){
  const progressPage=$("page-progress"),wasHidden=progressPage.classList.contains("hidden");
  progressPage.classList.remove("hidden");document.body.classList.add("printing-progress");
  try{window.print()}
  finally{
    document.body.classList.remove("printing-progress");
    if(wasHidden)progressPage.classList.add("hidden");
  }
}
function renderChart(){
  const ctx=$("performance-chart");if(chart)chart.destroy();
  const dayKeys=[...new Set(attempts.map(a=>new Date(a.created_at).toISOString().slice(0,10)))].sort();
  const labels=dayKeys.map(day=>formatDate(`${day}T12:00:00Z`,{dateStyle:"medium",timeZone:"UTC"}));
  const datasets=COURSES.map(course=>({
    label:course,
    data:dayKeys.map(day=>{
      const rows=attempts.filter(a=>a.course===course&&new Date(a.created_at).toISOString().slice(0,10)===day);
      return rows.length?rows.reduce((sum,a)=>sum+100*Number(a.score)/Number(a.total_marks),0)/rows.length:null;
    }),
    tension:.25,spanGaps:true
  }));
  chart=new Chart(ctx,{type:"line",data:{labels,datasets},options:{responsive:true,interaction:{mode:"index",intersect:false},scales:{y:{beginAtZero:true,max:100,title:{display:true,text:"Average score (%)"}}},plugins:{legend:{position:"bottom"}}}});
}
async function renderAchievements(){
  const pageVisible=!$("page-achievements").classList.contains("hidden");
  if(achievementRenderInProgress){
    if(pageVisible){
      const activeLoading=$("achievement-loading");
      const workspace=$("achievement-workspace");
      workspace.classList.add("is-loading");workspace.setAttribute("aria-busy","true");
      if(activeLoading.hidden){
        achievementLoadingStartedAt=performance.now();
        activeLoading.hidden=false;activeLoading.classList.remove("hidden");
      }
    }
    return;
  }
  achievementRenderInProgress=true;
  const loading=$("achievement-loading"),workspace=$("achievement-workspace");
  achievementLoadingStartedAt=pageVisible?performance.now():null;
  if(pageVisible){
    workspace.classList.add("is-loading");workspace.setAttribute("aria-busy","true");
    loading.hidden=false;loading.classList.remove("hidden","is-hiding");
  }
  try{
  if(!currentUser||currentProfileRole==="guest"){
    $("achievement-list").textContent="";$("achievement-completed-list").textContent="";$("daily-achievement-list").textContent="";return;
  }
  const userId=currentUser.id;
  let achievements=[],userRows=[],progressRows=[],dailyData=null;
  if(isOfflineMode()){
    const snapshot=await loadOfflineSnapshot("achievements",userId);
    if(currentUser?.id!==userId)return;
    if(!snapshot){
      message("achievement-status","No saved achievements are available offline yet. Connect once to load them.",true);
      return;
    }
    const cached=snapshot.value||{};
    achievements=Array.isArray(cached.achievements)?cached.achievements:[];
    userRows=Array.isArray(cached.userRows)?cached.userRows:[];
    progressRows=Array.isArray(cached.progressRows)?cached.progressRows:[];
    dailyData=cached.dailyData||null;
    showOfflineSnapshotAge(snapshot);
  }else{
    try{await syncUnlockedAchievements()}catch(error){console.info("Achievement sync unavailable.",error)}
    const [achievementResult,userResult]=await Promise.all([
      db.from("achievements").select("*").order("gem_reward"),
      db.from("user_achievements").select("achievement_id,claimed,unlocked_at").eq("user_id",userId)
    ]);
    if(achievementResult.error||userResult.error){
      if(!isOfflineMode()){
        message("achievement-status","Achievements could not be loaded. Apply the latest migration.",true);
        return;
      }
      const snapshot=await loadOfflineSnapshot("achievements",userId);
      if(!snapshot){
        message("achievement-status","No saved achievements are available offline yet. Connect once to load them.",true);
        return;
      }
      const cached=snapshot.value||{};
      achievements=Array.isArray(cached.achievements)?cached.achievements:[];
      userRows=Array.isArray(cached.userRows)?cached.userRows:[];
      progressRows=Array.isArray(cached.progressRows)?cached.progressRows:[];
      dailyData=cached.dailyData||null;
      showOfflineSnapshotAge(snapshot);
    }else{
      achievements=achievementResult.data||[];
      userRows=userResult.data||[];
      const progressResult=await db.rpc("get_achievement_progress");
      if(progressResult.error){
        console.error("Could not load permanent achievement progress.",progressResult.error);
        message("achievement-status",`Achievement progress is unavailable: ${progressResult.error.message}. Apply migration 15 to enable it.`,true);
        if(isOfflineMode()){
          const snapshot=await loadOfflineSnapshot("achievements",userId);
          if(snapshot){
            const cached=snapshot.value||{};
            achievements=Array.isArray(cached.achievements)?cached.achievements:achievements;
            userRows=Array.isArray(cached.userRows)?cached.userRows:userRows;
            progressRows=Array.isArray(cached.progressRows)?cached.progressRows:[];
            dailyData=cached.dailyData||null;
            showOfflineSnapshotAge(snapshot);
          }
        }
      }else{
        progressRows=Array.isArray(progressResult.data)?progressResult.data:[];
        message("achievement-status","");
      }
    }
  }
  const claimed=new Map(userRows.map(row=>[row.achievement_id,row]));
  const locked=achievements.filter(item=>!claimed.has(item.id));
  const completed=achievements.filter(item=>claimed.has(item.id));
  const progressById=new Map((Array.isArray(progressRows)?progressRows:[]).map(item=>[item.achievement_id,item]));
  $("achievement-list").innerHTML=locked.length?locked.map(item=>{
    const progressData=progressById.get(item.id)||{};
    const progress=Math.max(0,Number(progressData.progress)||0),target=Math.max(1,Number(progressData.target)||Number(item.requirement_value)||1);
    const shownProgress=Math.min(progress,target),percent=Math.min(100,Math.round(shownProgress/target*100));
    const progressText=progressData.detail?`${shownProgress} / ${target} · ${esc(progressData.detail)}`:`${shownProgress} / ${target}`;
    return `
    <article class="achievement">
      <strong>🔒 ${esc(item.title)}</strong><p>${esc(item.description)}</p>
      <div class="achievement-meta"><span class="achievement-pill">${esc(item.difficulty||"Medium")}</span><span class="achievement-pill">${item.gem_reward} Gems + ${item.gem_reward} XP</span></div>
      <small>Requirement: ${achievementRequirementSummary(item)}</small>
      <div class="achievement-progress" role="progressbar" aria-label="${esc(item.title)} progress" aria-valuemin="0" aria-valuemax="${target}" aria-valuenow="${shownProgress}"><span style="--progress:${percent/100}"></span></div>
      <div class="achievement-progress-label"><span>${progressText}</span><span>${percent}% complete</span></div>
    </article>`;
  }).join(""):'<p class="muted">You have unlocked every permanent achievement.</p>';
  $("achievement-completed-list").innerHTML=completed.length?completed.map(item=>{
    const progress=claimed.get(item.id);
    const action=!progress.claimed
      ?`<button class="button button-primary" type="button" data-claim-achievement="${esc(item.id)}" ${isOfflineMode()?"disabled":""}>${isOfflineMode()?"Connect to claim":`Claim ${item.gem_reward} Gems + ${item.gem_reward} XP`}</button>`
      :'<span class="status-pill status-published">Reward claimed</span>';
    return `<article class="achievement earned" data-achievement-card="${esc(item.id)}"><strong>${esc(item.icon)} ${esc(item.title)}</strong><p>${esc(item.description)}</p><div class="achievement-meta"><span class="achievement-pill">${esc(item.difficulty||"Medium")}</span><span class="achievement-pill">${item.gem_reward} Gems + ${item.gem_reward} XP</span></div>${action}</article>`;
  }).join(""):'<p class="muted">Complete a milestone to see it here.</p>';
  if(isOfflineMode())await renderDailyAchievements(dailyData);
  else{
    dailyData=await renderDailyAchievements();
    void saveOfflineSnapshot("achievements",{achievements,userRows,progressRows,dailyData},userId)
      .catch(cacheError=>console.warn("Could not save achievements for offline viewing.",cacheError));
  }
  }finally{
    if(achievementLoadingStartedAt!==null){
      const loadingDuration=performance.now()-achievementLoadingStartedAt;
      if(loadingDuration<650){
        await new Promise(resolve=>setTimeout(resolve,650-loadingDuration));
      }
      loading.classList.add("is-hiding");
      workspace.classList.remove("is-loading");
      workspace.classList.add("achievement-revealing");
      await new Promise(resolve=>setTimeout(resolve,300));
    }
    loading.hidden=true;loading.classList.add("hidden");loading.classList.remove("is-hiding");
    workspace.classList.remove("is-loading","achievement-revealing");workspace.setAttribute("aria-busy","false");
    achievementLoadingStartedAt=null;
    achievementRenderInProgress=false;
  }
}
async function syncUnlockedAchievements(){
  if(!currentUser||currentProfileRole==="guest")return;
  const {error}=await db.rpc("sync_unlocked_achievements");
  if(error)throw error;
}
async function renderDailyAchievements(cachedData=null){
  if(!currentUser||currentProfileRole==="guest")return;
  let dailyData=cachedData;
  if(!dailyData&&isOfflineMode()){
    const snapshot=await loadOfflineSnapshot("achievements");
    dailyData=snapshot?.value?.dailyData||null;
    if(snapshot)showOfflineSnapshotAge(snapshot);
    if(!dailyData){message("daily-achievement-status","No saved daily achievements are available offline yet.",true);return null}
  }else if(!dailyData){
    let rpcResult;
    try{rpcResult=await db.rpc("get_daily_achievements")}
    catch(error){message("daily-achievement-status",error.message,true);return null}
    const {data,error}=rpcResult;
    if(error){message("daily-achievement-status",error.message,true);return null}
    dailyData=data&&typeof data==="object"&&!Array.isArray(data)?data:{};
  }
  const items=Array.isArray(dailyData.items)?dailyData.items:[];
  if(Number.isFinite(Number(dailyData.xp))&&Number(dailyData.xp)!==currentProfileXp){
    currentProfileXp=Number(dailyData.xp);renderProfileProgression();
  }
  $("daily-achievement-list").innerHTML=items.length?items.map(item=>{
    const progress=Math.max(0,Number(item.progress)||0),target=Math.max(1,Number(item.target)||1);
    const percent=Math.min(100,Math.round(progress/target*100));
    const completed=!!item.reward_awarded;
    return `<article class="achievement ${completed?"earned":""}">
      <strong>${esc(item.title)}</strong><p>${esc(item.description)}</p>
      <div class="achievement-meta"><span class="achievement-pill">Daily</span><span class="achievement-pill">+${Number(item.xp_reward)||0} XP</span></div>
      <div class="achievement-progress" role="progressbar" aria-label="${esc(item.title)} progress" aria-valuemin="0" aria-valuemax="${target}" aria-valuenow="${Math.min(progress,target)}"><span style="--progress:${percent/100}"></span></div>
      <div class="achievement-progress-label"><span>${Math.min(progress,target)} / ${target}</span><span>${completed?"XP awarded":`${percent}% complete`}</span></div>
    </article>`;
  }).join(""):'<p class="muted">No daily achievements are available right now.</p>';
  message("daily-achievement-status",items.some(item=>item.reward_awarded)?"Completed daily rewards are credited automatically as XP.":"Complete these challenges before the daily reset.");
  startDailyAchievementCountdown(dailyData.reset_at);
  return dailyData;
}
function startDailyAchievementCountdown(resetAt){
  if(dailyAchievementTimer)clearInterval(dailyAchievementTimer);
  const resetTime=Date.parse(resetAt);
  const update=()=>{
    const remaining=Math.max(0,Math.floor((resetTime-Date.now())/1000));
    const hours=String(Math.floor(remaining/3600)).padStart(2,"0");
    const minutes=String(Math.floor(remaining%3600/60)).padStart(2,"0");
    const seconds=String(remaining%60).padStart(2,"0");
    $("daily-achievement-countdown").textContent=`${hours}:${minutes}:${seconds}`;
    if(remaining===0){clearInterval(dailyAchievementTimer);dailyAchievementTimer=null;void renderDailyAchievements()}
  };
  if(!Number.isFinite(resetTime)){$("daily-achievement-countdown").textContent="--:--:--";return}
  update();dailyAchievementTimer=setInterval(update,1000);
}
async function recordStudyActivity(activityType,statusId,flashcardId=null){
  let result;
  try{result=await db.rpc("record_study_activity",{p_activity_type:activityType,p_flashcard_id:flashcardId})}
  catch(error){message(statusId,`Study activity was saved, but achievement progress could not be updated: ${error.message}`,true);return false}
  const {data,error}=result;
  if(error){message(statusId,`Study activity was saved, but achievement progress could not be updated: ${error.message}`,true);return false}
  if(Number.isFinite(Number(data?.xp))&&Number(data.xp)!==currentProfileXp){
    currentProfileXp=Number(data.xp);renderProfileProgression();
  }
  if(!$("achievement-daily-panel").hidden)void renderDailyAchievements();
  if(document.querySelector('[data-page="achievements"].active'))await renderAchievements();
  return true;
}
async function completeFocusSession(sessionId){
  try{
    const {data,error}=await db.rpc("complete_focus_session",{p_session_id:sessionId});
    if(error){message("focus-save-status",`Focus session completed, but achievement progress could not be updated: ${error.message}`,true);return}
    if(Number.isFinite(Number(data?.xp))&&Number(data.xp)!==currentProfileXp){
      currentProfileXp=Number(data.xp);renderProfileProgression();
    }
    if(!$("achievement-daily-panel").hidden)void renderDailyAchievements();
    message("focus-save-status",data?.recorded?"Focus session recorded toward your achievements.":"Focus session completed.");
  }catch(error){
    message("focus-save-status",`Focus session completed, but achievement progress could not be updated: ${error.message}`,true);
  }
}
async function cancelFocusSession(sessionId){
  try{
    const {error}=await db.rpc("cancel_focus_session",{p_session_id:sessionId});
    if(error)message("focus-save-status",`Focus timer reset, but the session could not be cancelled on the server: ${error.message}`,true);
  }catch(error){
    message("focus-save-status",`Focus timer reset, but the session could not be cancelled on the server: ${error.message}`,true);
  }
}
async function loadProfile(){
  if(!currentUser)return;
  const guest=currentProfileRole==="guest";
  profileAcademicFieldsAvailable=true;publicStreakSettingAvailable=true;
  const userId=currentUser.id,panel=document.querySelector(".profile-panel");
  panel.setAttribute("aria-busy","true");message("profile-message","Loading your profile…");
  try{
    const baseFields=guest
      ?["display_name","full_name","class_name","medical_school"]
      :["display_name","leaderboard_opt_in","public_streak_opt_in","full_name","class_name","favorite_subject","quiz_rank","medical_school","specialty_interest","avatar_url","equipped_items"];
    let fields=guest?[...baseFields]:[...baseFields,"preferences","activity_reset_at"];
    let profile;
    if(isOfflineMode()){
      const cached=await loadOfflineSnapshot("profile",userId);
      if(!cached)throw new Error("No saved profile is available offline yet.");
      profile={data:cached.value,error:null};
      showOfflineSnapshotAge(cached);
    }else profile=await db.from("profiles").select(fields.join(",")).eq("id",userId).single();
    let preferencesAvailable=!guest,resetMarkerAvailable=!guest,academicFieldsAvailable=true,avatarColumnsAvailable=!guest;
    for(let retry=0;profile.error&&retry<5;retry++){
      const errorText=profile.error.message||"";
      if(preferencesAvailable&&(profile.error.code==="42703"||profile.error.code==="PGRST204")&&/preferences.*(column|schema cache)|column.*preferences/i.test(errorText)){
        preferencesAvailable=false;fields=fields.filter(field=>field!=="preferences");
      }else if(resetMarkerAvailable&&(profile.error.code==="42703"||profile.error.code==="PGRST204")&&/activity_reset_at.*(column|schema cache)|column.*activity_reset_at/i.test(errorText)){
        resetMarkerAvailable=false;fields=fields.filter(field=>field!=="activity_reset_at");
      }else if(academicFieldsAvailable&&(profile.error.code==="42703"||profile.error.code==="PGRST204")&&/(medical_school|specialty_interest).*(column|schema cache)|column.*(medical_school|specialty_interest)/i.test(errorText)){
        academicFieldsAvailable=false;fields=fields.filter(field=>field!=="medical_school"&&field!=="specialty_interest");
      }else if(avatarColumnsAvailable&&(profile.error.code==="42703"||profile.error.code==="PGRST204")&&/(avatar_url|equipped_items).*(column|schema cache)|column.*(avatar_url|equipped_items)/i.test(errorText)){
        avatarColumnsAvailable=false;fields=fields.filter(field=>field!=="avatar_url"&&field!=="equipped_items");
      }else if(publicStreakSettingAvailable&&(profile.error.code==="42703"||profile.error.code==="PGRST204")&&/(public_streak_opt_in).*(column|schema cache)|column.*public_streak_opt_in/i.test(errorText)){
        publicStreakSettingAvailable=false;fields=fields.filter(field=>field!=="public_streak_opt_in");
      }else break;
      console.warn("The profile table is missing a newer optional settings column.",profile.error);
      profile=await db.from("profiles").select(fields.join(",")).eq("id",userId).single();
    }
    if(profile.error)throw profile.error;
    const {data}=profile;
    if(currentUser?.id!==userId)return;
    if(!isOfflineMode())void saveOfflineSnapshot("profile",data,userId).catch(cacheError=>console.warn("Could not save your profile for offline viewing.",cacheError));
    activityResetSyncAvailable=resetMarkerAvailable;
    profileAcademicFieldsAvailable=academicFieldsAvailable;
    if(avatarColumnsAvailable){
      currentProfileVisuals={avatar_url:data.avatar_url||null,equipped_items:data.equipped_items||{}};
      currentProfileGemSettings.equipped_items=data.equipped_items||currentProfileGemSettings.equipped_items||{};
      selectedPresetAvatar=typeof data.equipped_items?.avatar==="string"?data.equipped_items.avatar:"";
      renderPresetAvatars();
    }
    const activityWasReset=resetMarkerAvailable&&data.activity_reset_at?applyActivityResetMarker(data.activity_reset_at):false;
    if(preferencesAvailable&&data.preferences&&typeof data.preferences==="object"&&!Array.isArray(data.preferences)){
      userPreferences=sanitizeUserPreferences({...userPreferences,...data.preferences});
      applyUserPreferences();fillSettingsForm();renderQuizzes();renderWeeklyQuizGoal();renderCourseFocus();
    }
    applyShopPreviewOrEquipped();
    const displayName=data.display_name||data.full_name||"Student";
    $("display-name").value=displayName;$("class-name").value=data.class_name||"";$("medical-school").value=data.medical_school||"";
    $("specialty-interest").value=data.specialty_interest||"";$("favorite-subject").value=data.favorite_subject||"";$("quiz-rank").value=data.quiz_rank||"";
    $("profile-banner-photo").checked=userPreferences.profileBannerPhoto;
    $("leaderboard-opt-in").checked=!guest&&!!data.leaderboard_opt_in;$("settings-leaderboard-opt-in").checked=!guest&&!!data.leaderboard_opt_in;
    $("settings-public-streak-opt-in").checked=!guest&&!!data.public_streak_opt_in;
    $("settings-public-streak-opt-in").disabled=guest||!publicStreakSettingAvailable;
    $("settings-public-streak-help").textContent=publicStreakSettingAvailable
      ?"Your streak stays private unless you turn this on. Public streak sharing also requires leaderboard participation."
      :"Apply supabase/migrations/17_public_profile_study_stats.sql to enable this separate privacy setting.";
    setProfileIdentity(displayName);
    renderProfileOverview();
    if(!guest)loadProfilePhotoForUser(userId,avatarColumnsAvailable?data.avatar_url:null);
    else setProfilePhoto(null);
    renderProfileMetrics();renderRecentItems();
    $("home-display-name").textContent=displayName;$("home-class-name").textContent=data.class_name||"Class / year not set";
    if(!guest&&!preferencesAvailable)message("settings-message","Preferences are stored on this browser until the latest schema.sql is applied for cross-device sync.");
    message("profile-message",academicFieldsAvailable?"":"Run the latest schema.sql to sync medical school and specialty details.");
    if(activityWasReset)await loadAttempts();
  }catch(error){
    console.error("Could not load profile settings.",error);
    message("profile-message","Could not load profile settings: "+error.message,true);
  }finally{panel.removeAttribute("aria-busy")}
}
async function syncActivityResetMarker(refreshResults=false){
  if(!currentUser||!activityResetSyncAvailable)return false;
  const userId=currentUser.id;
  try{
    const {data,error}=await db.from("profiles").select("activity_reset_at").eq("id",userId).single();
    if(error)throw error;
    if(currentUser?.id!==userId||!data.activity_reset_at)return false;
    const reset=applyActivityResetMarker(data.activity_reset_at);
    if(reset&&refreshResults)await loadAttempts();
    return reset;
  }catch(error){console.error("Could not check the latest activity reset.",error);return false}
}
function applyThemeColor(color){
  if(!/^#[0-9a-f]{6}$/i.test(color))return false;
  const root=document.body,channels=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)),dark=root.classList.contains("theme-dark");
  const mix=(accentRatio,base)=>"#"+channels.map(c=>Math.round(c*accentRatio+base*(1-accentRatio)).toString(16).padStart(2,"0")).join("");
  root.style.setProperty("--teal",color);
  root.style.setProperty("--teal-dark",dark?mix(.68,255):mix(.78,0));
  root.style.setProperty("--teal-text",dark?mix(.42,255):color);
  if(shopItem(currentProfileGemSettings.equipped_items?.theme)?.category==="themes"){
    root.style.setProperty("--theme-focus",`rgba(${channels.join(",")},${dark?".34":".12"})`);
    syncMobileBrowserTheme();
    return true;
  }
  if(dark){
    root.style.setProperty("--paper",mix(.12,12));
    root.style.setProperty("--white",mix(.16,24));
    root.style.setProperty("--surface-raised",mix(.2,34));
    root.style.setProperty("--ink","#f4f6f7");
    root.style.setProperty("--muted","#c4cdd2");
    root.style.setProperty("--line",mix(.34,92));
  }
  root.style.setProperty("--mint",mix(dark ? .18 : .1,dark?22:255));
  root.style.setProperty("--theme-soft",mix(dark ? .2 : .11,dark?18:255));
  root.style.setProperty("--theme-softer",dark?mix(.14,15):mix(.04,255));
  root.style.setProperty("--theme-border",mix(dark ? .36 : .15,dark?52:255));
  root.style.setProperty("--theme-notice",mix(dark ? .2 : .07,dark?18:255));
  root.style.setProperty("--theme-notice-border",mix(dark ? .4 : .2,dark?48:255));
  root.style.setProperty("--theme-notice-text",dark?mix(.28,255):mix(.78,0));
  root.style.setProperty("--theme-outline-border",mix(dark ? .46 : .35,dark?80:255));
  root.style.setProperty("--theme-focus",`rgba(${channels.join(",")},${dark?".34":".12"})`);
  syncMobileBrowserTheme();
  return true;
}
function defaultSeasonalCalendarSetting(){
  return{
    events:BUILTIN_SEASONAL_EVENTS.map(event=>({...event,enabled:true})),
    custom_events:[],birthday_theme_id:"spring-sakura-festival"
  };
}
function daysInMonth(year,month){
  return Number.isInteger(month)&&month>=1&&month<=12?new Date(Date.UTC(year,month,0)).getUTCDate():0;
}
function parseSeasonalCalendarSetting(value){
  const defaults=defaultSeasonalCalendarSetting();
  if(typeof value!=="string"||!value.trim())return defaults;
  try{
    const stored=JSON.parse(value);
    if(!stored||typeof stored!=="object"||Array.isArray(stored))return defaults;
    const events=BUILTIN_SEASONAL_EVENTS.map(defaultEvent=>{
      const saved=Array.isArray(stored.events)?stored.events.find(event=>event?.id===defaultEvent.id):null;
      return{
        ...defaultEvent,
        enabled:typeof saved?.enabled==="boolean"?saved.enabled:true,
        theme_id:shopItem(saved?.theme_id)?.category==="themes"?saved.theme_id:defaultEvent.theme_id
      };
    });
    const customIds=new Set(),customEvents=[];
    if(Array.isArray(stored.custom_events)){
      stored.custom_events.slice(0,20).forEach(event=>{
        const id=typeof event?.id==="string"?event.id:"";
        const name=typeof event?.name==="string"?event.name.trim():"";
        const month=Number(event?.month),day=Number(event?.day);
        if(!/^custom-[a-zA-Z0-9_-]{1,72}$/.test(id)||customIds.has(id)||!name||name.length>60||
          !Number.isInteger(month)||!Number.isInteger(day)||day<1||day>daysInMonth(2000,month)||
          shopItem(event?.theme_id)?.category!=="themes")return;
        customIds.add(id);customEvents.push({id,name,month,day,theme_id:event.theme_id,enabled:event.enabled!==false});
      });
    }
    return{
      events,custom_events:customEvents,
      birthday_theme_id:shopItem(stored.birthday_theme_id)?.category==="themes"?stored.birthday_theme_id:defaults.birthday_theme_id
    };
  }catch(error){
    console.warn("Could not parse the recurring celebration calendar.",error);
    return defaults;
  }
}
function easterDateParts(year){
  const a=year%19,b=Math.floor(year/100),c=year%100,d=Math.floor(b/4),e=b%4;
  const f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30;
  const i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451);
  const value=h+l-7*m+114;
  return{month:Math.floor(value/31),day:value%31+1};
}
function localCelebrationDate(date=new Date()){
  const preferred=userPreferences.timeZone||Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC";
  let timeZone=preferred;
  try{new Intl.DateTimeFormat("en-US",{timeZone}).format(date)}
  catch{timeZone="UTC"}
  const parts=new Intl.DateTimeFormat("en-US",{timeZone,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(date);
  const values=Object.fromEntries(parts.filter(part=>part.type!=="literal").map(part=>[part.type,Number(part.value)]));
  return{year:values.year,month:values.month,day:values.day};
}
function activeSeasonalCelebration(){
  const localDate=localCelebrationDate(),manual=seasonalThemeSetting,now=Date.now();
  if(manual&&now>=Date.parse(manual.starts_at)&&now<Date.parse(manual.ends_at)){
    const item=shopItem(manual.theme_id);
    if(item?.category==="themes")return{
      event_id:`admin-${Date.parse(manual.starts_at)}`,event_year:localDate.year,
      theme_id:manual.theme_id,name:item.name,kind:"override",
      key:`admin-${Date.parse(manual.starts_at)}:${localDate.year}`
    };
  }
  const isBirthday=birthdayPreference?.enabled&&(
    (Number(birthdayPreference.month)===localDate.month&&Number(birthdayPreference.day)===localDate.day)||
    (Number(birthdayPreference.month)===2&&Number(birthdayPreference.day)===29&&localDate.month===2&&localDate.day===28&&
      !(localDate.year%4===0&&(localDate.year%100!==0||localDate.year%400===0)))
  );
  if(birthdaySettingAvailable&&isBirthday){
    const themeId=seasonalCalendarSetting?.birthday_theme_id||defaultSeasonalCalendarSetting().birthday_theme_id;
    if(shopItem(themeId)?.category==="themes")return{
      event_id:"birthday",event_year:localDate.year,theme_id:themeId,name:"Birthday",
      kind:"birthday",key:`birthday:${localDate.year}`
    };
  }
  const events=[...(seasonalCalendarSetting?.events||[]),...(seasonalCalendarSetting?.custom_events||[])];
  const event=events.find(candidate=>{
    if(candidate.enabled===false)return false;
    const date=candidate.date==="easter"?easterDateParts(localDate.year):candidate;
    return Number(date.month)===localDate.month&&Number(date.day)===localDate.day&&shopItem(candidate.theme_id)?.category==="themes";
  });
  return event?{
    event_id:event.id,event_year:localDate.year,theme_id:event.theme_id,name:event.name,
    kind:"calendar",key:`${event.id}:${localDate.year}`
  }:null;
}
function activeSeasonalTheme(){
  const celebration=activeSeasonalCelebration();
  const item=shopItem(celebration?.theme_id);
  return item?.category==="themes"?item:null;
}
function animateThemeSwitch(item,previousThemeId){
  if(!previousThemeId||previousThemeId===item.id)return;
  let overlay=$("theme-transition-overlay");
  if(!overlay){
    overlay=document.createElement("div");overlay.id="theme-transition-overlay";
    overlay.className="theme-transition-overlay";overlay.setAttribute("aria-hidden","true");
    document.body.append(overlay);
  }
  overlay.style.background="var(--theme-page-background,var(--paper))";
  overlay.classList.remove("is-animating");
  requestAnimationFrame(()=>overlay.classList.add("is-animating"));
  if(themeTransitionTimer)clearTimeout(themeTransitionTimer);
  themeTransitionTimer=setTimeout(()=>{overlay.classList.remove("is-animating");themeTransitionTimer=null},550);
}
function applyShopPalette(item){
  const palette=item?.palette?.[document.body.classList.contains("theme-dark")?"dark":"light"];
  if(!palette)return false;
  const previousThemeId=document.body.dataset.themeId||"";
  const design=item.designTokens||{};
  const properties={
    "--paper":palette.paper,"--white":palette.surface,"--surface-raised":palette.raised,
    "--ink":palette.ink,"--muted":palette.muted,"--line":palette.line,
    "--teal":palette.accent,"--teal-dark":palette.accentStrong,"--teal-text":palette.accentText,
    "--mint":palette.soft,"--theme-soft":palette.soft,"--theme-softer":palette.softer,
    "--theme-border":palette.border,"--theme-notice":palette.notice,
    "--theme-notice-border":palette.noticeBorder,"--theme-notice-text":palette.noticeText,
    "--theme-outline-border":palette.border,"--theme-focus":`${palette.accent}44`,
    "--theme-page-background":palette.pageBackground||"var(--paper)",
    "--theme-surface-background":palette.surfaceBackground||"none",
    "--theme-button-background":palette.buttonBackground||"var(--teal)",
    "--theme-button-text":palette.buttonText||"#ffffff",
    "--font-display":design.fontDisplay||"Manrope, sans-serif",
    "--font-body":design.fontBody||"DM Sans, sans-serif",
    "--radius-card":design.radiusCard||"1rem",
    "--border-style":design.borderStyle||"solid",
    "--shadow-glow":design.shadowGlow||"0 0 24px rgba(8,127,140,.16)",
    "--bg-pattern":design.bgPattern||"none",
    "--motion-ease":design.motionEase||"cubic-bezier(.2,.7,.25,1)",
    "--motion-duration":design.motionStyle==="spring"?"420ms":design.motionStyle==="ambient"?"360ms":"180ms"
  };
  Object.entries(properties).forEach(([name,value])=>document.body.style.setProperty(name,value));
  document.body.dataset.themeId=item.id;
  document.body.dataset.themeMotion=design.motionStyle||"snappy";
  const mascot=$("active-theme-mascot");
  if(mascot)mascot.textContent=design.mascot||item.symbol||"✦";
  animateThemeSwitch(item,previousThemeId);
  syncMobileBrowserTheme();
  return true;
}
function applyCurrentShopTheme(){
  const theme=activeSeasonalTheme()||shopItem(currentProfileGemSettings.equipped_items?.theme);
  if(theme?.category==="themes"&&applyShopPalette(theme))return true;
  ["--paper","--white","--surface-raised","--ink","--muted","--line","--teal","--teal-dark","--teal-text","--mint","--theme-soft","--theme-softer","--theme-border","--theme-notice","--theme-notice-border","--theme-notice-text","--theme-outline-border","--theme-focus","--theme-page-background","--theme-surface-background","--theme-button-background","--theme-button-text",...THEME_STYLE_PROPERTIES].forEach(name=>document.body.style.removeProperty(name));
  document.body.dataset.themeId="";document.body.dataset.themeMotion="snappy";
  if($("active-theme-mascot"))$("active-theme-mascot").textContent="🩺";
  return applyThemeColor(DEFAULT_THEME_COLOR);
}
function applyShopPreviewOrEquipped(){
  if(activeSeasonalTheme())return applyCurrentShopTheme();
  const preview=activeShopPreview?.themeId?shopItem(activeShopPreview.themeId):null;
  return preview?applyShopPalette(preview):applyCurrentShopTheme();
}
function parseSeasonalThemeSetting(value){
  if(typeof value!=="string"||!value.trim())return null;
  try{
    const setting=JSON.parse(value);
    const start=Date.parse(setting?.starts_at),end=Date.parse(setting?.ends_at);
    if(typeof setting?.theme_id!=="string"||shopItem(setting.theme_id)?.category!=="themes"||!Number.isFinite(start)||!Number.isFinite(end)||end<=start)return null;
    return {theme_id:setting.theme_id,starts_at:new Date(start).toISOString(),ends_at:new Date(end).toISOString()};
  }catch(error){console.warn("Could not parse the seasonal theme setting.",error);return null}
}
function seasonalThemeOptions(selectedId){
  return(window.SHOP_CATALOG||[]).filter(item=>item.category==="themes")
    .map(item=>`<option value="${esc(item.id)}"${item.id===selectedId?" selected":""}>${esc(item.symbol||"✦")} ${esc(item.name)}</option>`).join("");
}
function seasonalBuiltinEventRow(event){
  const dateLabel=event.date==="easter"?"Easter Sunday (date varies yearly)":`Every ${new Intl.DateTimeFormat("en",{month:"long",timeZone:"UTC"}).format(new Date(Date.UTC(2000,event.month-1,event.day)))}`;
  return`<div class="seasonal-calendar-event-row" data-seasonal-event-row data-event-id="${esc(event.id)}">
    <div class="seasonal-calendar-event-copy"><strong>${esc(event.name)}</strong><small>${dateLabel}</small></div>
    <label class="seasonal-calendar-enabled"><input type="checkbox" data-event-enabled${event.enabled===false?"":" checked"}> Active</label>
    <label>Celebration theme<select data-event-theme required>${seasonalThemeOptions(event.theme_id)}</select></label>
  </div>`;
}
function seasonalCustomEventRow(event){
  const monthName=new Intl.DateTimeFormat("en",{month:"long",timeZone:"UTC"}).format(new Date(Date.UTC(2000,event.month-1,event.day)));
  return`<div class="seasonal-calendar-event-row" data-seasonal-event-row data-custom-event="true" data-event-id="${esc(event.id)}" data-event-name="${esc(event.name)}" data-event-month="${event.month}" data-event-day="${event.day}">
    <div class="seasonal-calendar-event-copy"><strong>${esc(event.name)}</strong><small>Every ${monthName} ${event.day}</small></div>
    <label class="seasonal-calendar-enabled"><input type="checkbox" data-event-enabled${event.enabled===false?"":" checked"}> Active</label>
    <label>Celebration theme<select data-event-theme required>${seasonalThemeOptions(event.theme_id)}</select></label>
    <button class="button button-outline" type="button" data-remove-seasonal-event aria-label="Remove ${esc(event.name)}">Remove</button>
  </div>`;
}
function renderSeasonalCalendarAdmin(){
  const form=$("seasonal-calendar-form");if(!form)return;
  const section=form.closest(".admin-section");
  if(!isAdmin){section?.classList.add("hidden");return}
  section?.classList.remove("hidden");
  if(seasonalCalendarFormDirty||form.contains(document.activeElement))return;
  const setting=seasonalCalendarSetting||defaultSeasonalCalendarSetting();
  const builtInRows=$("seasonal-calendar-events");
  builtInRows.innerHTML=BUILTIN_SEASONAL_EVENTS.map(defaultEvent=>{
    const event=setting.events.find(candidate=>candidate.id===defaultEvent.id)||defaultEvent;
    return seasonalBuiltinEventRow({...defaultEvent,...event});
  }).join("");
  $("seasonal-birthday-theme").innerHTML=seasonalThemeOptions(setting.birthday_theme_id);
  $("seasonal-custom-theme").innerHTML=seasonalThemeOptions(setting.custom_events[0]?.theme_id||"spring-sakura-festival");
  $("seasonal-custom-events").innerHTML=setting.custom_events.map(seasonalCustomEventRow).join("");
}
function createSeasonalEventId(){
  return typeof window.crypto?.randomUUID==="function"?window.crypto.randomUUID().replace(/-/g,""):`${Date.now().toString(36)}-${Math.random().toString(36).slice(2,9)}`;
}
function readSeasonalCalendarForm(){
  const events=[],customEvents=[];
  for(const row of $("seasonal-calendar-events").querySelectorAll("[data-seasonal-event-row]")){
    const id=row.dataset.eventId,themeId=row.querySelector("[data-event-theme]").value;
    if(!BUILTIN_SEASONAL_EVENTS.some(event=>event.id===id)||shopItem(themeId)?.category!=="themes")return{error:"Choose a valid theme for every built-in celebration."};
    events.push({id,enabled:row.querySelector("[data-event-enabled]").checked,theme_id:themeId});
  }
  for(const row of $("seasonal-custom-events").querySelectorAll("[data-seasonal-event-row]")){
    const id=row.dataset.eventId,name=row.dataset.eventName?.trim()||"";
    const month=Number(row.dataset.eventMonth),day=Number(row.dataset.eventDay),themeId=row.querySelector("[data-event-theme]").value;
    if(!/^custom-[a-zA-Z0-9_-]{1,72}$/.test(id)||!name||name.length>60||
      !Number.isInteger(month)||!Number.isInteger(day)||day<1||day>daysInMonth(2000,month)||
      shopItem(themeId)?.category!=="themes")return{error:"A custom celebration contains invalid date or theme details."};
    customEvents.push({id,name,month,day,theme_id:themeId,enabled:row.querySelector("[data-event-enabled]").checked});
  }
  if(customEvents.length>20)return{error:"Add no more than 20 custom celebrations."};
  const birthdayThemeId=$("seasonal-birthday-theme").value;
  if(shopItem(birthdayThemeId)?.category!=="themes")return{error:"Choose a valid birthday celebration theme."};
  return{setting:{version:1,events,custom_events:customEvents,birthday_theme_id:birthdayThemeId}};
}
async function saveSeasonalCalendarSetting(setting){
  const {error}=await db.from("app_settings").upsert({
    key:SEASONAL_CALENDAR_SETTING_KEY,value:JSON.stringify(setting),updated_at:new Date().toISOString()
  },{onConflict:"key"});
  if(error)throw error;
  seasonalCalendarSetting=parseSeasonalCalendarSetting(JSON.stringify(setting));
  await loadSeasonalThemeSetting();
}
function localDateTimeValue(value){
  const date=new Date(value);
  if(!Number.isFinite(date.getTime()))return "";
  return new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16);
}
function renderSeasonalThemeAdmin(){
  const form=$("seasonal-theme-form");if(!form)return;
  const select=$("seasonal-theme-id");
  if(!isAdmin){form.closest(".admin-section")?.classList.add("hidden");return}
  form.closest(".admin-section")?.classList.remove("hidden");
  const isEditing=form.contains(document.activeElement),selected=select.value;
  const themes=(window.SHOP_CATALOG||[]).filter(item=>item.category==="themes");
  select.innerHTML=themes.map(item=>`<option value="${esc(item.id)}">${esc(item.symbol||"✦")} ${esc(item.name)} · ${esc(item.id)}</option>`).join("");
  if(isEditing){select.value=selected;renderSeasonalCalendarAdmin();return}
  const setting=seasonalThemeSetting;
  if(setting){
    select.value=setting.theme_id;
    $("seasonal-theme-start").value=localDateTimeValue(setting.starts_at);
    $("seasonal-theme-end").value=localDateTimeValue(setting.ends_at);
  }else{
    select.value=themes[0]?.id||"";
    $("seasonal-theme-start").value=localDateTimeValue(new Date().toISOString());
    $("seasonal-theme-end").value=localDateTimeValue(new Date(Date.now()+7*DAY_MILLISECONDS).toISOString());
  }
  renderSeasonalCalendarAdmin();
}
function seasonalCelebrationKey(setting){
  return currentUser&&setting?`medstudy:seasonal-celebration:${currentUser.id}:${setting.event_id}:${setting.event_year}`:"";
}
async function openSeasonalThemeCelebration(setting){
  const key=seasonalCelebrationKey(setting),item=shopItem(setting?.theme_id),modal=$("seasonal-theme-modal");
  if(!key||!item||!modal)return false;
  const userId=currentUser.id,sessionKey=`${userId}:${setting.key}`;
  if(seasonalPopupOpeningKey)return true;
  if(seasonalCelebrationShownKey===sessionKey){seasonalCelebrationPending=false;return false}
  try{
    if(localStorage.getItem(key)==="shown"){
      seasonalCelebrationShownKey=sessionKey;seasonalCelebrationPending=false;return false;
    }
  }catch(error){console.warn("Could not read the local celebration state.",error)}
  seasonalPopupOpeningKey=sessionKey;
  let shouldShow=seasonalCelebrationClaimedKey===sessionKey,syncWarning="";
  if(!shouldShow){
    try{
      const {data,error}=await db.rpc("claim_seasonal_celebration",{p_event_id:setting.event_id,p_event_year:setting.event_year});
      if(error)throw error;
      shouldShow=data===true;
      if(shouldShow)seasonalCelebrationClaimedKey=sessionKey;
    }catch(error){
      console.error("Could not sync this celebration across devices.",error);
      syncWarning=/claim_seasonal_celebration|schema cache|function .* does not exist/i.test(error.message||"")
        ?"Cross-device celebration sync needs migration 18."
        :`Cross-device celebration sync failed: ${error.message||"unknown error"}.`;
      try{
        shouldShow=localStorage.getItem(key)!=="shown";
      }catch(storageError){console.warn("Could not save the local celebration state.",storageError);shouldShow=true}
    }
  }
  if(currentUser?.id!==userId){if(seasonalPopupOpeningKey===sessionKey)seasonalPopupOpeningKey="";return false}
  if(!shouldShow){
    seasonalCelebrationShownKey=sessionKey;
    if(seasonalPopupOpeningKey===sessionKey)seasonalPopupOpeningKey="";
    seasonalCelebrationClaimedKey="";
    seasonalCelebrationPending=false;
    maybeOpenNextAutomaticPopup();
    return false;
  }
  if(hasOpenPopup()){
    if(seasonalPopupOpeningKey===sessionKey)seasonalPopupOpeningKey="";
    seasonalCelebrationPending=true;
    return false;
  }
  if(activeSeasonalCelebration()?.key!==setting.key){
    if(seasonalPopupOpeningKey===sessionKey)seasonalPopupOpeningKey="";
    seasonalCelebrationPending=!!activeSeasonalCelebration();
    seasonalCelebrationClaimedKey="";
    maybeOpenNextAutomaticPopup();
    return false;
  }
  seasonalCelebrationShownKey=sessionKey;
  try{localStorage.setItem(key,"shown")}catch(error){console.warn("Could not save the local celebration state.",error)}
  $("seasonal-theme-mascot").textContent=item.designTokens?.mascot||item.symbol||"🎉";
  $("seasonal-theme-title").textContent=`Happy ${setting.name}!`;
  const birthday=setting.kind==="birthday";
  $("seasonal-theme-description").textContent=birthday
    ?"Enjoy your personal birthday theme today. It will switch back to your saved theme afterward."
    :"This celebration theme is bringing a little extra joy to the hub today. Your saved theme and unlocked items will return afterward.";
  if(syncWarning)$("seasonal-theme-description").textContent+=` ${syncWarning} It may appear again on another device.`;
  const confetti=$("seasonal-confetti");
  confetti.innerHTML=Array.from({length:22},(_,index)=>`<span style="--confetti-x:${(index*37+11)%100}%;--confetti-delay:${(index%7)*45}ms;--confetti-hue:${(index*53)%360}deg"></span>`).join("");
  seasonalReturnFocus=document.activeElement;
  modal.classList.add("is-open");modal.setAttribute("aria-hidden","false");document.body.classList.add("dialog-open");
  pushAppOverlayHistory("seasonal-theme");
  $("seasonal-theme-done").focus();
  seasonalCelebrationPending=false;if(seasonalPopupOpeningKey===sessionKey)seasonalPopupOpeningKey="";seasonalCelebrationClaimedKey="";
  return true;
}
function maybeShowSeasonalThemeCelebration(){
  maybeOpenNextAutomaticPopup();
}
function closeSeasonalThemeCelebration(){
  const modal=$("seasonal-theme-modal");if(!modal?.classList.contains("is-open"))return;
  modal.classList.remove("is-open");modal.setAttribute("aria-hidden","true");
  closeAppOverlayHistory("seasonal-theme");
  if(!document.querySelector(".streak-modal.is-open,#public-profile-modal.is-open,#focus-modal.is-open"))document.body.classList.remove("dialog-open");
  if(seasonalReturnFocus?.isConnected)seasonalReturnFocus.focus({preventScroll:true});
  seasonalReturnFocus=null;
  maybeOpenNextAutomaticPopup();
}
async function loadSeasonalThemeSetting(){
  if(!currentUser)return false;
  const userId=currentUser.id;
  try{
    await loadBirthdayPreference(userId);
    if(currentUser?.id!==userId)return false;
    const previousThemeId=activeSeasonalTheme()?.id||"";
    const {data,error}=await db.from("app_settings").select("value").eq("key",SEASONAL_THEME_SETTING_KEY).maybeSingle();
    if(error){
      console.error("Could not load the global seasonal theme.",error);
      if(isAdmin)message("seasonal-theme-status",`Global seasonal theme could not be loaded: ${error.message}`,true);
      return false;
    }
    if(currentUser?.id!==userId)return false;
    seasonalThemeSetting=parseSeasonalThemeSetting(data?.value);
    const {data:calendarData,error:calendarError}=await db.from("app_settings").select("value").eq("key",SEASONAL_CALENDAR_SETTING_KEY).maybeSingle();
    if(calendarError){
      console.error("Could not load the recurring celebration calendar.",calendarError);
      if(isAdmin)message("seasonal-calendar-status",`Could not load recurring celebrations: ${calendarError.message}`,true);
      seasonalCalendarSetting=defaultSeasonalCalendarSetting();
    }else seasonalCalendarSetting=parseSeasonalCalendarSetting(calendarData?.value);
    if(currentUser?.id!==userId)return false;
    const activeEvent=activeSeasonalCelebration(),activeTheme=activeSeasonalTheme();
    const activeKey=activeEvent?`${userId}:${activeEvent.key}`:"";
    if(currentProfileGemSettings.equipped_items?.theme||activeTheme||previousThemeId)applyShopPreviewOrEquipped();
    if(isAdmin)renderSeasonalThemeAdmin();
    seasonalCelebrationPending=!!activeEvent&&activeKey!==seasonalCelebrationShownKey;
    return true;
  }catch(error){
    if(currentUser?.id===userId){
      console.error("Could not load the global seasonal theme.",error);
      if(isAdmin)message("seasonal-theme-status",`Global seasonal theme could not be loaded: ${error.message}`,true);
    }
    return false;
  }finally{
    if(currentUser?.id===userId){
      seasonalThemeSettingReady=true;
      maybeOpenNextAutomaticPopup();
    }
  }
}
async function saveSeasonalThemeSetting(setting){
  const {error}=await db.from("app_settings").upsert({
    key:SEASONAL_THEME_SETTING_KEY,value:setting?JSON.stringify(setting):"",updated_at:new Date().toISOString()
  },{onConflict:"key"});
  if(error)throw error;
  await loadSeasonalThemeSetting();
}
function startSeasonalThemeRefresh(){
  if(seasonalThemeRefreshTimer)clearInterval(seasonalThemeRefreshTimer);
  seasonalThemeRefreshTimer=setInterval(()=>{
    if(currentUser&&document.visibilityState==="visible")void loadSeasonalThemeSetting();
  },60_000);
}
function cancelShopPreview(){
  if(shopPreviewTimer){clearTimeout(shopPreviewTimer);shopPreviewTimer=null}
  const hadAvatarPreview=!!activeShopPreview?.profile;
  activeShopPreview=null;
  applyCurrentShopTheme();
  if(hadAvatarPreview){renderCurrentAvatar();renderPresetAvatars()}
}
function previewShopItem(item){
  if(!item||!currentUser)return;
  cancelShopPreview();
  if(item.category==="themes"){
    activeShopPreview={userId:currentUser.id,themeId:item.id};
    applyShopPalette(item);
  }else if(item.category!=="boosters"){
    const equipped={...(currentProfileGemSettings.equipped_items||{})};
    const key=item.slot||(item.category==="frames"?"frame":item.category);
    if(key==="outfit")delete equipped.scrubs;
    equipped[key]=item.id;
    activeShopPreview={
      userId:currentUser.id,
      profile:{...currentProfileVisuals,avatar_url:key==="avatar"?null:currentProfileVisuals.avatar_url,equipped_items:equipped}
    };
    renderCurrentAvatar();renderPresetAvatars();
  }else return;
  message("gems-shop-status",`Previewing ${item.name}. The preview will reset in 10 seconds.`);
  shopPreviewTimer=setTimeout(()=>{
    shopPreviewTimer=null;cancelShopPreview();
    message("gems-shop-status","Preview ended. Your saved theme and profile cosmetics are unchanged.");
  },10000);
}
function renderGemBalance(){
  const balance=Number(currentProfileGems)||0;
  const formatted=balance.toLocaleString();
  const count=$("gem-balance-count"),button=$("gem-balance-button");
  if(count)count.textContent=formatted;
  if(button)button.classList.toggle("hidden",currentProfileRole==="guest");
  if(button)button.setAttribute("aria-label",`Open Gems Shop, balance: ${balance} gems${currentProfileRole==="guest"?" (disabled for Guest accounts)":""}`);
  const shopBalance=$("shop-balance");
  if(shopBalance)shopBalance.textContent=`Balance: ${formatted} gems${currentProfileRole==="guest"?" · Gems disabled in Guest mode":""}`;
}
function syncGemBalance(value,fallback=currentProfileGems){
  const balance=Number(value);
  currentProfileGems=Number.isFinite(balance)&&balance>=0?balance:fallback;
  renderGemBalance();
}
function syncMobileBrowserTheme(){
  const color=document.querySelector('meta[name="theme-color"]');
  const appleStyle=document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
  const pageColor=getComputedStyle(document.body).getPropertyValue("--paper").trim();
  if(color&&/^#[0-9a-f]{6}$/i.test(pageColor))color.content=pageColor;
  if(appleStyle)appleStyle.content=document.body.classList.contains("theme-dark")?"black":"default";
}
function applyGuestMode(){
  const guest=currentProfileRole==="guest";
  $("home-intro").textContent=guest
    ?"Explore available medical quizzes and review your personal results."
    :"Choose a course, practise with a quiz, then review your progress.";
  $("home-quickstart-text").textContent=guest
    ?"Choose a course and open an available quiz to get started."
    :"Open a quiz or visit the resource library for notes, textbooks and selected video lessons.";
  $("profile-page-intro").textContent=guest
    ?"Manage your name and limited academic profile details."
    :"Your study profile, learning preferences and account details.";
  if(guest){
    if(shopPreviewTimer){clearTimeout(shopPreviewTimer);shopPreviewTimer=null}
    activeShopPreview=null;
    document.body.classList.add("guest-mode");
    closeGroupChat();closeSettings();closeNotificationPanel();
    closeStreakCelebration();closeFocusMode();
    notifications=[];calendarNotifications=[];renderNotifications();
    currentProfileGems=0;currentProfileGemsEnabled=false;currentProfileXp=0;currentProfileLevel=1;
    currentProfileGemSettings={unlocked_items:[],equipped_items:{}};
    currentProfileVisuals={avatar_url:null,equipped_items:{}};selectedPresetAvatar="";
    studyStreak={current:0,longest:0,lastActiveDate:null,freezeUsed:false,syncStatus:""};renderStudyStreak();
    userPreferences={...DEFAULT_USER_PREFERENCES,quizFavorites:[]};
    document.body.classList.remove("theme-dark");
    applyCurrentShopTheme();
    setProfilePhoto(null);renderProfileProgression();
    if(document.querySelector(".profile-tab-panel:not(.hidden)")?.id!=="profile-tab-overview")$("profile-tab-button-overview").click();
    if(!["home","quizzes","progress","profile"].includes(document.querySelector(".page:not(.hidden)")?.id?.replace(/^page-/,"")))showPage("home");
  }else{
    document.body.classList.remove("guest-mode");
  }
  const badge=document.querySelector(".profile-member-badge");
  if(badge)badge.innerHTML=`<span aria-hidden="true">●</span> ${guest?"GUEST — PRIVATE & UNVERIFIED":"METROS member"}`;
  const aiLauncher=$("ai-assistant-launch");
  if(aiLauncher)aiLauncher.classList.toggle("hidden",!window.medstudyCanUseAi?.());
  renderGemBalance();
}
async function buyOrEquipShopItem(itemId){
  if(!currentUser)return;
  cancelShopPreview();
  const item=(window.SHOP_CATALOG||[]).find(entry=>entry.id===itemId);
  if(!item||currentProfileRole==="guest")return;
  if(item.category==="boosters"&&item.id!=="pomodoro-chimes"){
    if(pendingBoosterActions.has(item.id))return;
    pendingBoosterActions.add(item.id);
    try{
      const {data,error}=await db.rpc("purchase_booster",{p_booster_id:item.id});
      if(error){message("gems-shop-status",error.message,true);return}
      syncGemBalance(data?.gems,Math.max(0,currentProfileGems-item.price));
      const refreshed=await loadBoosterStatus();
      message("gems-shop-status",refreshed
        ?`${item.name} purchased. ${Number(data?.quantity)||0} in your inventory.`
        :`${item.name} was purchased, but your booster inventory could not be refreshed.`,!refreshed);
    }catch(error){message("gems-shop-status",`Could not purchase ${item.name}: ${error.message}`,true)}
    finally{pendingBoosterActions.delete(item.id)}
    return;
  }
  if(item.available===false){message("gems-shop-status",item.description||"This item is not available yet.",true);return}
  const owned=(currentProfileGemSettings.unlocked_items||[]).includes(itemId);
  if(!owned){
    const {data,error}=await db.rpc("buy_shop_item",{p_item_id:item.id});
    if(error){message("gems-shop-status",error.message,true);return}
    const unlocked=[...new Set([...(currentProfileGemSettings.unlocked_items||[]),itemId])];
    currentProfileGemSettings.unlocked_items=unlocked;
    syncGemBalance(data,Math.max(0,currentProfileGems-item.price));
  }
  const equipped={...(currentProfileGemSettings.equipped_items||{})};
  const key=item.slot||(item.category==="themes"?"theme":item.category==="frames"?"frame":item.category);
  if(equipped[key]===itemId){delete equipped[key]}else{equipped[key]=itemId}
  if(item.category==="scrubs"&&item.slot==="outfit")delete equipped.scrubs;
  const updates={equipped_items:equipped};
  const {error}=await db.from("profiles").update(updates).eq("id",currentUser.id);
  if(error){message("gems-shop-status",error.message,true);return}
  currentProfileGemSettings.equipped_items=equipped;
  currentProfileVisuals.equipped_items=equipped;
  if(item.slot==="avatar")selectedPresetAvatar=equipped.avatar||"";
  invalidatePublicProfileVisuals(currentUser.id);
  if(item.category==="themes"){
    applyCurrentShopTheme();
  }
  renderCurrentAvatar();renderPresetAvatars();
  message("gems-shop-status",owned?"Shop item equip state updated.":"Purchase complete; item equipped.");
  renderGemsShop();
}
function shopPreview(item,equipKey,equipped){
  if(item.category==="themes"){
    const palette=item.palette?.[document.body.classList.contains("theme-dark")?"dark":"light"];
    return `<div class="shop-theme-preview" style="--preview-paper:${palette?.paper||"#f5f8fa"};--preview-surface:${palette?.surface||"#fff"};--preview-raised:${palette?.raised||"#f7fbfa"};--preview-accent:${palette?.accent||"#087f8c"};--preview-line:${palette?.line||"#dce5eb"}"><span class="shop-theme-sidebar"></span><span class="shop-theme-top"></span><span class="shop-theme-panel"></span><span class="shop-theme-panel short"></span><b>${item.symbol||"✦"}</b></div>`;
  }
  if(item.category==="boosters"){
    const previewLabel=item.id==="streak-shield"?"Streak protection":item.id==="double-xp"?"XP boost":item.id==="hint-pass"?"Quiz clue":"Focus timer sound";
    return `<div class="shop-booster-preview"><span aria-hidden="true">${esc(item.symbol||"⏱️")}</span><strong>${esc(previewLabel)}</strong></div>`;
  }
  const previewEquipment={...equipped,[equipKey]:item.id};
  if(equipKey==="outfit")delete previewEquipment.scrubs;
  const previewProfile={...currentProfileVisuals,avatar_url:equipKey==="avatar"?null:currentProfileVisuals.avatar_url,equipped_items:previewEquipment};
  const title=avatarTitle(previewProfile);
  return `<div class="shop-avatar-preview">${avatarMarkup($("display-name")?.value||"METROS Student",currentUser?.id,"shop-preview-avatar",previewProfile)}<span class="shop-preview-detail">${esc(item.symbol||"✦")} ${esc(title?title.name:item.name)}</span></div>`;
}
function boosterRemainingTime(activeUntil){
  const remaining=Date.parse(activeUntil)-Date.now();
  if(!Number.isFinite(remaining)||remaining<=0)return "";
  const minutes=Math.ceil(remaining/60000),days=Math.floor(minutes/1440),hours=Math.floor(minutes%1440/60),rest=minutes%60;
  return [days?`${days}d`:"",hours?`${hours}h`:"",!days&&rest?`${rest}m`:""].filter(Boolean).join(" ")||"<1m";
}
function renderFunctionalBooster(item){
  const state=userBoosterStatus[item.id]||{quantity:0,active_until:null};
  const quantity=Math.max(0,Number(state.quantity)||0),active=Date.parse(state.active_until)>Date.now();
  const unit=item.id==="streak-shield"?"freezes":item.id==="hint-pass"?"passes":"tokens";
  const inventory=boosterStatusLoaded?`<span class="booster-inventory">${quantity} ${unit} in inventory</span>`:'<span class="booster-inventory">Checking your inventory…</span>';
  const buyButton=`<button class="button button-outline" type="button" data-shop-buy="${esc(item.id)}" ${boosterStatusLoaded?"":"disabled"}>Buy · ${item.price} Gems</button>`;
  let controls=inventory;
  if(item.id==="streak-shield"){
    controls+=`<p class="booster-status">Held freezes automatically cover one missed day between check-ins.</p>${buyButton}`;
  }else if(item.id==="double-xp"){
    controls+=active
      ?`<p class="booster-status is-active">ACTIVE · ${esc(boosterRemainingTime(state.active_until))} remaining</p>`
      :quantity?'<p class="booster-status">Ready to activate for 48 hours.</p>':'<p class="booster-status">Buy a token, then activate it when you want the 48-hour boost.</p>';
    if(quantity&&!active)controls+='<button class="button button-primary" type="button" data-booster-activate="double-xp">Activate · 48 hours</button>';
    controls+=buyButton;
  }else if(item.id==="hint-pass"){
    if(quantity&&boosterStatusLoaded){
      const options=hintableQuizzes.map(quiz=>`<option value="${esc(quiz.id)}">${esc(quiz.title)}</option>`).join("");
      controls+=`<label class="booster-quiz-select">Select an unlocked quiz<select id="booster-hint-quiz" ${options?"":"disabled"}><option value="">Choose a quiz</option>${options}</select></label>
        <button class="button button-primary" type="button" data-booster-hint="hint-pass" ${options?"":"disabled"}>Reveal hint · 1 pass</button>`;
      if(!options)controls+='<p class="booster-status">No unlocked quizzes with an admin-authored hint are available yet.</p>';
    }else if(!quantity&&boosterStatusLoaded){
      controls+='<p class="booster-status">Purchase a pass, then choose an unlocked quiz with an authored hint.</p>';
    }
    if(revealedQuizHint)controls+=`<div class="booster-revealed-hint"><strong>Hint · ${esc(revealedQuizHint.title)}</strong><p>${esc(revealedQuizHint.hint)}</p></div>`;
    controls+=buyButton;
  }
  return `<article class="shop-item shop-item-booster rarity-${esc(String(item.rarity).toLowerCase())}">
    ${shopPreview(item,item.id,userBoosterStatus)}
    <div class="shop-item-copy"><div class="shop-item-labels"><span class="rarity-label">${esc(item.rarity)}</span></div><h3>${esc(item.name)}</h3><p>${esc(item.description||"Study booster.")}</p></div>
    <div class="shop-actions">${controls}</div></article>`;
}
function formatBoosterInventoryError(error){
  console.error("Could not load booster inventory.",error);
  const detail=error.code==="PGRST202"||error.code==="PGRST205"
    ?"Run the latest booster migration in Supabase to enable boosters."
    :"Could not load booster inventory: "+error.message;
  message("gems-shop-status",detail,true);
}
async function loadBoosterStatus(){
  if(!currentUser||currentProfileRole==="guest"){
    userBoosterStatus={};hintableQuizzes=[];revealedQuizHint=null;boosterStatusUserId=null;boosterStatusLoaded=true;
    if(boosterRefreshTimer){clearInterval(boosterRefreshTimer);boosterRefreshTimer=null}
    renderGemsShop();return false;
  }
  const userId=currentUser.id;
  if(boosterStatusUserId!==userId){
    userBoosterStatus={};hintableQuizzes=[];revealedQuizHint=null;boosterStatusLoaded=false;boosterStatusUserId=userId;
  }
  try{
    const [boosterResult,hintResult]=await Promise.all([
      db.from("user_boosters").select("booster_id,quantity,active_until").eq("user_id",userId),
      db.rpc("list_hintable_quizzes")
    ]);
    if(currentUser?.id!==userId)return false;
    if(boosterResult.error||hintResult.error){
      boosterStatusLoaded=false;formatBoosterInventoryError(boosterResult.error||hintResult.error);renderGemsShop();return false;
    }
    userBoosterStatus=Object.fromEntries((boosterResult.data||[]).map(row=>[row.booster_id,row]));
    hintableQuizzes=Array.isArray(hintResult.data)?hintResult.data:[];
    boosterStatusLoaded=true;
    if(boosterRefreshTimer){clearInterval(boosterRefreshTimer);boosterRefreshTimer=null}
    if(Date.parse(userBoosterStatus["double-xp"]?.active_until)>Date.now()){
      boosterRefreshTimer=setInterval(()=>{
        if(currentUser?.id!==userId){clearInterval(boosterRefreshTimer);boosterRefreshTimer=null;return}
        if(shopCategory==="boosters")renderGemsShop();
        if(Date.parse(userBoosterStatus["double-xp"]?.active_until)<=Date.now()){
          clearInterval(boosterRefreshTimer);boosterRefreshTimer=null;
        }
      },60000);
    }
    renderGemsShop();return true;
  }catch(error){
    if(currentUser?.id===userId){boosterStatusLoaded=false;formatBoosterInventoryError(error);renderGemsShop()}
    return false;
  }
}
async function activateBooster(boosterId){
  if(!currentUser||currentProfileRole==="guest")return;
  if(pendingBoosterActions.has(boosterId))return;
  pendingBoosterActions.add(boosterId);
  try{
    const {data,error}=await db.rpc("activate_booster",{p_booster_id:boosterId});
    if(error){message("gems-shop-status",error.message,true);return}
    const refreshed=await loadBoosterStatus();
    message("gems-shop-status",refreshed
      ?`Double XP is active for 48 hours, until ${formatDateTime(data.active_until)}.`
      :"Double XP was activated, but your booster status could not be refreshed.",!refreshed);
  }catch(error){message("gems-shop-status",`Could not activate Double XP: ${error.message}`,true)}
  finally{pendingBoosterActions.delete(boosterId)}
}
async function revealQuizHint(){
  if(!currentUser||currentProfileRole==="guest")return;
  if(pendingBoosterActions.has("hint-pass"))return;
  pendingBoosterActions.add("hint-pass");
  const quizId=Number($("booster-hint-quiz").value);
  if(!Number.isSafeInteger(quizId)||quizId<=0){message("gems-shop-status","Select an unlocked quiz with an authored hint.",true);pendingBoosterActions.delete("hint-pass");return}
  try{
    const {data,error}=await db.rpc("redeem_quiz_hint",{p_quiz_id:quizId});
    if(error){message("gems-shop-status",error.message,true);return}
    const quiz=hintableQuizzes.find(item=>Number(item.id)===quizId);
    revealedQuizHint={title:quiz?.title||"Quiz",hint:data.hint};
    const refreshed=await loadBoosterStatus();
    message("gems-shop-status",refreshed
      ?`Hint revealed. ${Number(data.remaining)||0} pass${Number(data.remaining)===1?"":"es"} remaining.`
      :"Hint revealed, but your booster inventory could not be refreshed.",!refreshed);
  }catch(error){message("gems-shop-status",`Could not reveal the hint: ${error.message}`,true)}
  finally{pendingBoosterActions.delete("hint-pass")}
}
function renderGemsShop(){
  const grid=$("gems-shop-grid");if(!grid)return;
  const catalog=window.SHOP_CATALOG||[];
  const unlocked=new Set(Array.isArray(currentProfileGemSettings.unlocked_items)?currentProfileGemSettings.unlocked_items:[]);
  const equipped=currentProfileGemSettings.equipped_items&&typeof currentProfileGemSettings.equipped_items==="object"?currentProfileGemSettings.equipped_items:{};
  const styleFilters=$("shop-theme-style-filters");
  if(styleFilters)styleFilters.classList.toggle("hidden",shopCategory!=="themes");
  const items=catalog.filter(item=>item.category===shopCategory&&(shopRarity==="All"||item.rarity===shopRarity)
    &&(shopCategory!=="themes"||shopThemeStyle==="all"||item.themeStyle===shopThemeStyle));
  renderGemBalance();
  grid.innerHTML=items.map(item=>{
    if(item.category==="boosters"&&item.id!=="pomodoro-chimes")return renderFunctionalBooster(item);
    const equipKey=item.slot||(item.category==="themes"?"theme":item.category==="frames"?"frame":item.category);
    const owned=unlocked.has(item.id),isEquipped=equipped[equipKey]===item.id||equipped[item.category]===item.id||equipped[item.id]===true;
    const unavailable=item.available===false;
    return `<article class="shop-item${item.category==="boosters"?" shop-item-booster":""} rarity-${esc(String(item.rarity).toLowerCase())}${isEquipped?" is-equipped":""}">
      ${shopPreview(item,equipKey,equipped)}
      <div class="shop-item-copy"><div class="shop-item-labels"><span class="rarity-label">${esc(item.rarity)}</span>${isEquipped?'<span class="equipped-label">EQUIPPED</span>':""}</div><h3>${esc(item.name)}</h3><p>${esc(item.description||"A cosmetic for your study profile.")}</p></div>
      <div class="shop-actions">
      ${item.category!=="boosters"?`<button class="button button-light" type="button" data-shop-preview="${esc(item.id)}">Preview · 10 sec</button>`:""}
      ${unavailable?`<button class="button button-outline" type="button" disabled>Coming soon</button>`:
      owned?`<button class="button ${isEquipped?"button-primary":"button-outline"}" type="button" data-shop-toggle="${esc(item.id)}">${isEquipped?"Equipped":"Equip"}</button>`:
      `<button class="button ${item.category==="boosters"?"button-outline":"button-primary"}" type="button" data-shop-buy="${esc(item.id)}" ${currentProfileRole==="guest"?"disabled":""}>Buy · ${item.price} Gems</button>`}
      </div></article>`;
  }).join("")||'<p class="muted">No items match this filter.</p>';
}
async function loadGemsProfile(){
  if(!currentUser)return;
  if(currentProfileRole==="guest"){
    if(shopPreviewTimer){clearTimeout(shopPreviewTimer);shopPreviewTimer=null}
    activeShopPreview=null;
    currentProfileGems=0;currentProfileXp=0;currentProfileLevel=1;currentProfileGemsEnabled=false;
    currentProfileGemSettings={unlocked_items:[],equipped_items:{}};unlockedQuizIds.clear();
    userBoosterStatus={};hintableQuizzes=[];revealedQuizHint=null;boosterStatusUserId=null;boosterStatusLoaded=true;
    if(boosterRefreshTimer){clearInterval(boosterRefreshTimer);boosterRefreshTimer=null}
    applyGuestMode();renderGemBalance();renderQuizzes();return;
  }
  const userId=currentUser.id,offline=isOfflineMode();
  let data;
  if(offline){
    const snapshot=await loadOfflineSnapshot("gem-profile",userId);
    if(currentUser?.id!==userId)return;
    data=snapshot?.value;
    if(!data)return false;
    showOfflineSnapshotAge(snapshot);
  }else{
    const result=await db.from("profiles").select("gems,gems_enabled,unlocked_items,equipped_items,banner_blur,role,level,xp,avatar_url").eq("id",userId).single();
    if(result.error){
      if(isOfflineMode())return loadGemsProfile();
      return false;
    }
    data=result.data;
    void saveOfflineSnapshot("gem-profile",data,userId).catch(cacheError=>console.warn("Could not save your Gem profile for offline quiz access.",cacheError));
  }
  if(data.role==="guest"){
    if(shopPreviewTimer){clearTimeout(shopPreviewTimer);shopPreviewTimer=null}
    activeShopPreview=null;
    currentProfileRole="guest";currentProfileGems=0;currentProfileXp=0;currentProfileLevel=1;currentProfileGemsEnabled=false;
    currentProfileGemSettings={unlocked_items:[],equipped_items:{}};unlockedQuizIds.clear();
    userBoosterStatus={};hintableQuizzes=[];revealedQuizHint=null;boosterStatusUserId=null;boosterStatusLoaded=true;
    if(boosterRefreshTimer){clearInterval(boosterRefreshTimer);boosterRefreshTimer=null}
    applyGuestMode();renderGemBalance();renderQuizzes();return;
  }
  currentProfileGems=Number(data.gems)||0;
  currentProfileXp=Number(data.xp)||0;
  renderProfileProgression();
  currentProfileGemsEnabled=data.gems_enabled!==false&&data.role!=="guest";
  currentProfileRole=data.role==="guest"?"guest":data.role==="admin"?"admin":"member";
  currentProfileGemSettings={unlocked_items:Array.isArray(data.unlocked_items)?data.unlocked_items:[],equipped_items:data.equipped_items||{}};
  selectedPresetAvatar=typeof data.equipped_items?.avatar==="string"?data.equipped_items.avatar:"";
  currentProfileVisuals={avatar_url:data.avatar_url||currentProfileVisuals.avatar_url||null,equipped_items:data.equipped_items||{}};
  renderPresetAvatars();
  if(data.role==="guest")currentProfileGemSettings.gems_enabled=false;
  const blur=Math.min(20,Math.max(0,Number(data.banner_blur)||4));
  if($("banner-blur")){$("banner-blur").value=String(blur);$("banner-blur-value").textContent=`${blur} px`}
  document.documentElement.style.setProperty("--profile-banner-blur",`${blur}px`);
  if(document.documentElement.style.getPropertyValue("--profile-banner-blur")===""){document.documentElement.style.setProperty("--profile-banner-blur",`${Math.min(20,Math.max(0,Number(data.banner_blur)||4))}px`)}
  applyGuestMode();applyCurrentShopTheme();renderCurrentAvatar();renderGemBalance();renderGemsShop();
  if(offline){
    userBoosterStatus={};hintableQuizzes=[];boosterStatusLoaded=false;boosterStatusUserId=userId;
  }else await loadBoosterStatus();
  let unlockedIds;
  if(offline){
    const snapshot=await loadOfflineSnapshot("unlocked-quizzes",userId);
    unlockedIds=Array.isArray(snapshot?.value)?snapshot.value:[];
  }else{
    const unlockResult=await db.from("user_unlocked_quizzes").select("quiz_id").eq("user_id",userId);
    if(unlockResult.error){
      unlockedQuizIds.clear();console.error("Could not load quiz unlocks.",unlockResult.error);
      message("quiz-results-status","Could not load your quiz unlocks: "+unlockResult.error.message,true);renderQuizzes();return;
    }
    unlockedIds=(unlockResult.data||[]).map(row=>String(row.quiz_id));
    void saveOfflineSnapshot("unlocked-quizzes",unlockedIds,userId).catch(cacheError=>console.warn("Could not save quiz access for offline viewing.",cacheError));
  }
  unlockedQuizIds=new Set(unlockedIds.map(String));
  renderQuizzes();
}
window.medstudyCanUseAi=()=>currentUser&&currentProfileRole==="member"&&currentProfileGemsEnabled;
window.medstudySpendAiGem=async()=>{
  if(!window.medstudyCanUseAi())return false;
  if(currentProfileGems<10){message("ai-assistant-status","You need at least 10 Gems to open the AI assistant.",true);return false}
  if(!confirm("Opening the AI assistant spends 10 Gems once for this page session. Continue?")){
    message("ai-assistant-status","Canceled. No Gems were spent.");
    return false;
  }
  const {data,error}=await db.rpc("spend_gems",{p_amount:10});
  if(error){message("ai-assistant-status",error.message,true);showLiveNotice("AI Study Tools",error.message);return false}
  syncGemBalance(data,Math.max(0,currentProfileGems-10));
  renderGemsShop();
  return true;
};
document.addEventListener("click",event=>{
  const category=event.target.closest("[data-shop-category]");
  if(category){shopCategory=category.dataset.shopCategory;document.querySelectorAll("[data-shop-category]").forEach(el=>el.classList.toggle("active",el===category));renderGemsShop();animateTabPanel($("gems-shop-grid"));return}
  const rarity=event.target.closest("[data-rarity]");
  if(rarity){shopRarity=rarity.dataset.rarity;document.querySelectorAll("[data-rarity]").forEach(el=>el.classList.toggle("active",el===rarity));renderGemsShop();animateTabPanel($("gems-shop-grid"));return}
  const themeStyle=event.target.closest("[data-theme-style]");
  if(themeStyle){shopThemeStyle=themeStyle.dataset.themeStyle;document.querySelectorAll("[data-theme-style]").forEach(el=>el.classList.toggle("active",el===themeStyle));renderGemsShop();animateTabPanel($("gems-shop-grid"));return}
  const buy=event.target.closest("[data-shop-buy]");
  if(buy){buy.disabled=true;void buyOrEquipShopItem(buy.dataset.shopBuy).catch(error=>message("gems-shop-status","Shop action failed: "+error.message,true)).finally(()=>{if(buy.isConnected)buy.disabled=false});return}
  const activate=event.target.closest("[data-booster-activate]");
  if(activate){activate.disabled=true;void activateBooster(activate.dataset.boosterActivate).finally(()=>{if(activate.isConnected)activate.disabled=false});return}
  const useHint=event.target.closest("[data-booster-hint]");
  if(useHint){useHint.disabled=true;void revealQuizHint().finally(()=>{if(useHint.isConnected)useHint.disabled=false});return}
  const toggle=event.target.closest("[data-shop-toggle]");
  if(toggle){void buyOrEquipShopItem(toggle.dataset.shopToggle);return}
  const preview=event.target.closest("[data-shop-preview]");
  if(preview){
    const item=(window.SHOP_CATALOG||[]).find(entry=>entry.id===preview.dataset.shopPreview);
    if(item)previewShopItem(item);
  }
});
$("gem-balance-button").addEventListener("click",()=>{
  if(currentProfileRole==="guest"||isOfflineMode())return;
  showPage("profile");
  $("profile-tab-button-shop").click();
});
$("gem-achievements-shortcut").addEventListener("click",()=>{
  if(currentProfileRole==="guest")return;
  showPage("achievements");
  $("achievement-tab-completed").click();
});
$("profile-tab-button-shop").addEventListener("click",()=>{if(isOfflineMode())return;shopCategory="themes";shopThemeStyle="all";renderGemsShop()});
document.querySelectorAll("[data-open-theme-shop]").forEach(button=>button.addEventListener("click",()=>{
  if(currentProfileRole==="guest"||isOfflineMode())return;
  showPage("profile");$("profile-tab-button-shop").click();
}));
$("banner-blur").addEventListener("input",()=>{
  const value=Math.min(20,Math.max(0,Number($("banner-blur").value)||0));
  $("banner-blur-value").textContent=`${value} px`;
  document.documentElement.style.setProperty("--profile-banner-blur",`${value}px`);
});
$("edit-profile-button").addEventListener("click",()=>{
  $("profile-tab-button-overview").click();
  $("profile-editor").scrollIntoView({behavior:"smooth",block:"start"});
  $("display-name").focus({preventScroll:true});
});
document.querySelectorAll("[data-profile-tab]").forEach(button=>button.addEventListener("click",()=>{
  if(currentProfileRole==="guest"&&button.dataset.profileTab!=="overview")return;
  const activeTab=button.dataset.profileTab;
  document.querySelectorAll("[data-profile-tab]").forEach(tab=>{
    const active=tab===button;tab.classList.toggle("active",active);tab.setAttribute("aria-selected",String(active));
  });
  document.querySelectorAll(".profile-tab-panel").forEach(panel=>{
    const active=panel.id===`profile-tab-${activeTab}`;panel.hidden=!active;panel.classList.toggle("hidden",!active);
    if(active)animateTabPanel(panel);
  });
}));
function compressProfilePhoto(file){
  return new Promise((resolve,reject)=>{
    const objectUrl=URL.createObjectURL(file),image=new Image();
    image.onload=()=>{
      const scale=Math.min(1,PROFILE_PHOTO_MAX_DIMENSION/Math.max(image.naturalWidth,image.naturalHeight));
      const canvas=document.createElement("canvas");
      canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
      canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
      const context=canvas.getContext("2d");
      if(!context){URL.revokeObjectURL(objectUrl);reject(new Error("Image processing is unavailable in this browser."));return}
      context.drawImage(image,0,0,canvas.width,canvas.height);
      canvas.toBlob(blob=>{
        URL.revokeObjectURL(objectUrl);
        if(!blob){reject(new Error("The selected image could not be compressed. Try another image."));return}
        if(blob.type!=="image/webp"){reject(new Error("WebP image compression is unavailable in this browser."));return}
        if(blob.size>PROFILE_PHOTO_MAX_BYTES){reject(new Error("The optimized image is still too large. Choose a simpler or smaller photo."));return}
        resolve(blob);
      },"image/webp",.82);
    };
    image.onerror=()=>{URL.revokeObjectURL(objectUrl);reject(new Error("This browser could not read the selected image. If it is an iPhone HEIC/HEIF photo, export or share it as JPEG and try again."))};
    image.src=objectUrl;
  });
}
async function savePendingProfilePhoto(blob,userId){
  if(currentUser?.id!==userId)throw new Error("Your signed-in account changed before the photo could be saved.");
  const dataUrl=await new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>typeof reader.result==="string"?resolve(reader.result):reject(new Error("The optimized image could not be read."));
    reader.onerror=()=>reject(reader.error||new Error("Could not read the optimized image."));
    reader.readAsDataURL(blob);
  });
  const equippedItems={...(currentProfileGemSettings.equipped_items||{})};delete equippedItems.avatar;
  await queueOfflineAction({id:`${userId}:profile-photo`,type:"profile-photo",blob,equippedItems});
  localStorage.setItem(profilePhotoKey(userId),dataUrl);
  return dataUrl;
}
async function uploadProfilePhoto(file,onProgress=()=>{}){
  onProgress("Optimizing your profile picture…");
  const blob=await compressProfilePhoto(file),userId=currentUser?.id;
  if(db&&userId&&isOfflineMode()){
    onProgress("Saving your picture to this device until you reconnect…");
    return await savePendingProfilePhoto(blob,userId);
  }
  if(db&&currentUser){
    onProgress("Uploading your profile picture…");
    const path=`${currentUser.id}/avatar.webp`;
    let uploadResult;
    try{
      uploadResult=await db.storage.from(PROFILE_PHOTO_BUCKET).upload(path,blob,{
        contentType:"image/webp",upsert:true,cacheControl:"0"
      });
    }catch(error){
      if(isOfflineMode()){
        onProgress("Saving your picture to this device until you reconnect…");
        return await savePendingProfilePhoto(blob,userId);
      }
      throw error;
    }
    const {error}=uploadResult;
    if(error){
      if(isOfflineMode()){
        onProgress("Saving your picture to this device until you reconnect…");
        return await savePendingProfilePhoto(blob,userId);
      }
      throw error;
    }
    profilePhotoUrlCache.delete(path);
    try{return await signedProfilePhotoUrl(currentUser.id,path)}
    catch(error){
      if(isOfflineMode()){
        onProgress("Saving your picture to this device until you reconnect…");
        return await savePendingProfilePhoto(blob,userId);
      }
      throw error;
    }
  }
  onProgress("Saving your profile picture…");
  const dataUrl=await new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>typeof reader.result==="string"?resolve(reader.result):reject(new Error("The optimized image could not be read."));
    reader.onerror=()=>reject(reader.error||new Error("Could not read the optimized image."));
    reader.readAsDataURL(blob);
  });
  const key=profilePhotoKey();
  if(!key)throw new Error("Sign in before choosing a profile picture.");
  localStorage.setItem(key,dataUrl);
  return dataUrl;
}
$("profile-picture").addEventListener("change",async event=>{
  if(currentProfileRole==="guest"){event.target.value="";return}
  const file=event.target.files?.[0];
  if(!file)return;
  const extension=(file.name.split(".").pop()||"").toLowerCase();
  if(!["image/png","image/jpeg","image/webp","image/gif","image/heic","image/heif"].includes(file.type)
    &&!["png","jpg","jpeg","webp","gif","heic","heif"].includes(extension)){
    message("profile-photo-message","Choose a PNG, JPEG, WebP, GIF, HEIC or HEIF image.",true);event.target.value="";return;
  }
  if(file.size>PROFILE_PHOTO_MAX_INPUT_BYTES){
    message("profile-photo-message","Choose an image smaller than 10 MB.",true);event.target.value="";return;
  }
  const userId=currentUser?.id,button=$("profile-picture");
  if(!userId){message("profile-photo-message","Sign in before choosing a profile picture.",true);event.target.value="";return}
  cancelShopPreview();
  button.disabled=true;
  try{
    const photo=await uploadProfilePhoto(file,text=>message("profile-photo-message",text));
    if(currentUser?.id!==userId)return;
    const equipped={...(currentProfileGemSettings.equipped_items||{})};delete equipped.avatar;
    if(isOfflineMode()){
      selectedPresetAvatar="";currentProfileGemSettings.equipped_items=equipped;
      currentProfileVisuals={avatar_url:photo,equipped_items:equipped};
      invalidatePublicProfileVisuals(userId);renderPresetAvatars();setProfilePhoto(photo);
      message("profile-photo-message","Saved on this device. It will upload automatically when you reconnect.");
      return;
    }
    const storedPhoto=photo.startsWith("data:image/")?photo:`${currentUser.id}/avatar.webp`;
    const {error:profileError}=await db.from("profiles").update({avatar_url:storedPhoto,equipped_items:equipped}).eq("id",currentUser.id);
    if(profileError)throw profileError;
    try{localStorage.removeItem(profilePhotoKey(userId))}
    catch(error){console.warn("Could not clear the local profile-photo cache.",error)}
    selectedPresetAvatar="";
    currentProfileGemSettings.equipped_items=equipped;
    currentProfileVisuals={avatar_url:photo,equipped_items:equipped};
    invalidatePublicProfileVisuals(userId);
    renderPresetAvatars();
    setProfilePhoto(photo);
    message("profile-photo-message","Profile picture uploaded successfully.");
  }catch(error){
    console.error("Could not upload the profile picture.",error);
    message("profile-photo-message",error.message||"Could not upload the profile picture. Try again.",true);
  }finally{button.disabled=false}
  event.target.value="";
});
$("profile-banner-photo").addEventListener("change",event=>{
  if(currentProfileRole==="guest"){event.target.checked=false;return}
  const usePhoto=event.target.checked;
  const photo=document.querySelector("#profile-avatar-image").getAttribute("src");
  userPreferences.profileBannerPhoto=usePhoto;
  setProfilePhoto(photo);
  void savePersonalPreferences(
    {profileBannerPhoto:usePhoto},
    "profile-photo-message",
    usePhoto?"Profile banner preference saved.":"The profile banner will use your theme colours."
  );
});
$("remove-profile-picture").addEventListener("click",async()=>{
  if(currentProfileRole==="guest")return;
  cancelShopPreview();
  const key=profilePhotoKey();
  if(!key){message("profile-photo-message","Sign in before changing your profile picture.",true);return}
  const button=$("remove-profile-picture");button.disabled=true;
  try{
    if(db&&currentUser){
      const {error}=await db.storage.from(PROFILE_PHOTO_BUCKET).remove([`${currentUser.id}/avatar.webp`]);
      if(error)throw error;
    }
    const {error:profileError}=await db.from("profiles").update({avatar_url:null}).eq("id",currentUser.id);
    if(profileError)throw profileError;
    profilePhotoUrlCache.delete(`${currentUser.id}/avatar.webp`);
    localStorage.removeItem(key);
    currentProfileVisuals.avatar_url=null;invalidatePublicProfileVisuals(currentUser.id);
    setProfilePhoto(null);
    renderPresetAvatars();
    message("profile-photo-message","Profile picture removed.");
  }catch(error){
    console.error("Could not remove the saved profile picture.",error);
    message("profile-photo-message",error.message||"Could not remove the profile picture.",true);
  }finally{button.disabled=false}
});
$("profile-form").addEventListener("submit",async e=>{
  e.preventDefault();
  cancelShopPreview();
  if(!currentUser){message("profile-message","Sign in before saving your profile.",true);return}
  const guest=currentProfileRole==="guest",name=$("display-name").value.trim();
  if(!name){message("profile-message","Please enter a display name.",true);return}
  const updates={
    display_name:name,class_name:$("class-name").value.trim()||null
  };
  if(profileAcademicFieldsAvailable)updates.medical_school=$("medical-school").value.trim()||null;
  if(!guest){
    updates.favorite_subject=$("favorite-subject").value||null;
    updates.quiz_rank=$("quiz-rank").value.trim()||null;
    updates.leaderboard_opt_in=$("leaderboard-opt-in").checked;
    updates.specialty_interest=$("specialty-interest").value.trim()||null;
  }
  const {error}=await db.from("profiles").update(updates).eq("id",currentUser.id);
  const successMessage=guest
    ?"Basic profile saved."
    :profileAcademicFieldsAvailable?"Profile saved.":"Profile saved. Run the latest schema.sql to sync medical school and specialty details.";
  message("profile-message",error?error.message:successMessage,!!error);if(!error){
    if(!guest)$("settings-leaderboard-opt-in").checked=$("leaderboard-opt-in").checked;
    setProfileIdentity(name);$("home-display-name").textContent=name;renderCurrentAvatar();invalidatePublicProfileVisuals(currentUser.id);
    renderProfileOverview();
    $("home-class-name").textContent=$("class-name").value.trim()||"Class / year not set";
    if(!guest){renderLeaderboard();renderHomeLeaderboard()}
  }
});
async function saveUserSettings(event){
  event.preventDefault();
  if(!currentUser||currentProfileRole==="guest")return;
  const dailyPopupLimit=Number($("settings-notification-limit").value);
  if(!Number.isInteger(dailyPopupLimit)||dailyPopupLimit<1||dailyPopupLimit>20){message("settings-message","Reminder popup limit must be between 1 and 20.",true);return}
  const next={
    ...userPreferences,
    language:$("settings-language").value,timeZone:$("settings-timezone").value,region:$("settings-region").value,
    darkMode:$("settings-dark-mode").checked,density:$("settings-density").value,textSize:$("settings-text-size").value,
    streakMascot:$("settings-streak-mascot").value,
    announcementAlerts:$("settings-announcements").checked,scheduleAlerts:$("settings-schedule-reminders").checked,
    quietHours:$("settings-quiet-enabled").checked,quietStart:$("settings-quiet-start").value,quietEnd:$("settings-quiet-end").value,
    dailyPopupLimit,activityConsent:$("settings-activity-consent").checked,
    reduceMotion:$("settings-reduce-motion").checked,noAutoplay:$("settings-no-autoplay").checked,
    highContrast:$("settings-high-contrast").checked,colorVision:$("settings-color-vision").value,
    quizFavorites:userPreferences.quizFavorites,weeklyQuizGoal:userPreferences.weeklyQuizGoal
  };
  if(!next.quietStart||!next.quietEnd){message("settings-message","Enter both quiet-hour times.",true);return}
  const birthdayEnabled=$("settings-birthday-enabled").checked;
  const birthdayMonth=Number($("settings-birthday-month").value),birthdayDay=Number($("settings-birthday-day").value);
  if(birthdayEnabled&&!validBirthday(birthdayMonth,birthdayDay)){
    message("settings-message","Choose a valid birthday month and day. February 29 is supported; your birth year is never saved.",true);return;
  }
  userPreferences={...DEFAULT_USER_PREFERENCES,...next};
  if(!userPreferences.activityConsent)activityPendingSeconds=0;
  applyUserPreferences();
  updateAnnouncementPushControls();
  let localError=null,profileError=null,birthdayError=null,profileSyncNotice="",profileSyncWarning=false;
  try{localStorage.setItem(userPreferencesKey(),JSON.stringify(userPreferences))}
  catch(error){localError=error;console.error("Could not save device settings.",error)}
  if(birthdayEnabled||birthdayPreference?.enabled){
    try{
      if(birthdayEnabled){
        const {error}=await db.from("user_birthday_preferences").upsert({
          user_id:currentUser.id,birth_month:birthdayMonth,birth_day:birthdayDay,enabled:true,updated_at:new Date().toISOString()
        },{onConflict:"user_id"});
        if(error)throw error;
        birthdayPreference={month:birthdayMonth,day:birthdayDay,enabled:true};
      }else{
        const {error}=await db.from("user_birthday_preferences").delete().eq("user_id",currentUser.id);
        if(error)throw error;
        birthdayPreference=null;
      }
      birthdaySettingAvailable=true;
      renderBirthdayPreference();
    }catch(error){
      birthdayError=error;
      console.error("Could not save private birthday settings.",error);
      birthdaySettingAvailable=false;
      const missingTable=error.code==="42P01"||error.code==="PGRST205"||/does not exist|schema cache/i.test(error.message||"");
      $("settings-birthday-help").textContent=missingTable
        ?"Birthday storage is not available to the app yet. Confirm migration 18 completed, then retry; if it was just applied, reload the study hub."
        :`Birthday settings could not be saved: ${error.message}`;
      const retry=$("settings-birthday-retry");retry.hidden=false;retry.classList.remove("hidden");
    }
  }
  try{
    const profileUpdates={
      leaderboard_opt_in:$("settings-leaderboard-opt-in").checked,preferences:userPreferences,
      banner_blur:Number($("banner-blur")?.value)||4
    };
    if(publicStreakSettingAvailable)profileUpdates.public_streak_opt_in=$("settings-public-streak-opt-in").checked;
    let result=await db.from("profiles").update(profileUpdates).eq("id",currentUser.id);
    if(result.error&&(result.error.code==="42703"||result.error.code==="PGRST204")&&/(public_streak_opt_in).*(column|schema cache)|column.*public_streak_opt_in/i.test(result.error.message||"")){
      console.warn("Public streak sharing requires migration 17.",result.error);
      publicStreakSettingAvailable=false;
      $("settings-public-streak-opt-in").disabled=true;
      $("settings-public-streak-help").textContent="Apply supabase/migrations/17_public_profile_study_stats.sql to enable this separate privacy setting.";
      profileSyncNotice="Your other settings may save, but public streak sharing was not saved. Apply migration 17.";
      profileSyncWarning=true;
      delete profileUpdates.public_streak_opt_in;
      result=await db.from("profiles").update(profileUpdates).eq("id",currentUser.id);
    }
    if(result.error&&(result.error.code==="42703"||result.error.code==="PGRST204"||/preferences.*(column|schema cache)|column.*preferences/i.test(result.error.message||""))){
      console.warn("Account preference sync requires the latest schema.",result.error);
      if(!profileSyncWarning)profileSyncNotice="Device preferences are saved, but cross-device sync requires the latest schema.sql.";
      const fallbackUpdates={leaderboard_opt_in:$("settings-leaderboard-opt-in").checked};
      if(publicStreakSettingAvailable)fallbackUpdates.public_streak_opt_in=$("settings-public-streak-opt-in").checked;
      result=await db.from("profiles").update(fallbackUpdates).eq("id",currentUser.id);
    }
    profileError=result.error;
  }catch(error){profileError=error;console.error("Could not save account settings.",error)}
  $("leaderboard-opt-in").checked=$("settings-leaderboard-opt-in").checked;
  fillSettingsForm();
  if(!birthdayError&&birthdaySettingAvailable){
    applyShopPreviewOrEquipped();
    const activeEvent=activeSeasonalCelebration();
    seasonalCelebrationPending=!!activeEvent&&`${currentUser.id}:${activeEvent.key}`!==seasonalCelebrationShownKey;
    maybeOpenNextAutomaticPopup();
  }
  if(!profileError){renderLeaderboard();renderHomeLeaderboard()}
  if(liveNoticeTimer)startScheduleNotifications();
  const errors=[];
  if(localError)errors.push("Device preferences could not be saved: "+localError.message);
  if(birthdayError)errors.push("Birthday settings were not saved: "+birthdayError.message);
  if(profileError)errors.push("Other settings were saved on this device, but profile appearance/leaderboard preference failed: "+profileError.message);
  if(profileSyncWarning)errors.push(profileSyncNotice);
  message("settings-message",errors.join(" ")||profileSyncNotice||"Settings saved.",errors.length>0);
}
$("settings-form").addEventListener("submit",saveUserSettings);
$("settings-streak-mascot").addEventListener("change",()=>updateStreakMascots(studyStreak.current,$("settings-streak-mascot").value));
function resetCount(row,key){return Number(row?.[key])||0}
function formatResetCount(row,key,singular,plural=singular+"s"){
  const count=resetCount(row,key);
  return `${count} ${count===1?singular:plural}`;
}
async function resetMyStudyData(){
  if(!currentUser)return;
  if(!confirm("This permanently deletes your web activity, active-time totals, study streak and all quiz results. Your profile, account and study content will remain."))return;
  if(prompt("Type RESET MY STUDY DATA to confirm.")?.trim()!=="RESET MY STUDY DATA")return;
  const button=$("settings-reset-study-data");button.disabled=true;
  let resetCompleted=false;
  message("settings-reset-data-message","Resetting your study data…");
  try{
    const {data,error}=await db.rpc("reset_my_study_data");
    if(error)throw error;
    const row=Array.isArray(data)?data[0]:data;
    if(!row?.reset_at)throw new Error("The reset completed without returning its reset timestamp.");
    resetCompleted=true;
    applyActivityResetMarker(row.reset_at,true);
    attempts=[];
    renderPersonalStats();
    if(featureEnabled("leaderboards")){void renderLeaderboard();void renderHomeLeaderboard()}
    message("settings-reset-data-message",`Reset complete: ${formatResetCount(row,"activity_events_deleted","activity event")}, ${formatResetCount(row,"active_time_days_deleted","active-time total")}, ${formatResetCount(row,"streak_deleted","streak")} and ${formatResetCount(row,"quiz_results_deleted","quiz result")} cleared.`);
  }catch(error){
    console.error("Could not reset personal study data.",error);
    const detail=error.code==="PGRST202"?"Run the latest schema.sql in Supabase first. "+error.message:error.message;
    message("settings-reset-data-message",resetCompleted?"Study data was reset, but the page could not refresh: "+error.message:"Could not reset study data: "+detail,true);
  }finally{button.disabled=false}
}
$("settings-reset-study-data").addEventListener("click",resetMyStudyData);
async function sendPasswordReset(messageId="security-message"){
  if(!currentUser){message(messageId,"Sign in before requesting a password reset.",true);return}
  const {error}=await db.auth.resetPasswordForEmail(currentUser.email,{redirectTo:location.origin+location.pathname});
  message(messageId,error?error.message:"If the address is registered, a password-reset link has been sent.",!!error);
}
$("profile-reset-password").onclick=()=>sendPasswordReset();
$("settings-reset-password").addEventListener("click",()=>sendPasswordReset("settings-security-message"));
$("settings-signout-others").addEventListener("click",async()=>{
  if(!currentUser||!confirm("Sign out all other devices connected to this account? This device will remain signed in."))return;
  const button=$("settings-signout-others");button.disabled=true;message("settings-security-message","Signing out other devices…");
  try{
    const {error}=await db.auth.signOut({scope:"others"});
    if(error)throw error;
    message("settings-security-message","Other devices have been signed out. This device remains connected.");
  }catch(error){message("settings-security-message","Could not sign out other devices: "+error.message,true)}
  finally{button.disabled=false}
});
$("password-update-form").addEventListener("submit",async e=>{
  e.preventDefault();const password=$("new-password").value;
  const requiredSetup=!!currentUser?.user_metadata?.requires_password_setup;
  const update={password};
  if(requiredSetup)update.data={requires_password_setup:false};
  const {data,error}=await db.auth.updateUser(update);
  message("password-update-message",error?error.message:"Password updated. You can now continue using METROS Study Hub.",!!error);
  if(!error){
    $("password-update-form").classList.add("hidden");
    if(requiredSetup&&currentUser?.user_metadata?.requires_password_setup&&data.user)await signedIn(data.user);
    else $("auth-form").classList.remove("hidden");
  }
});
$("delete-account").onclick=async()=>{
  const ok=confirm("Permanently delete your account, profile, quiz history, chat messages and activity? This cannot be undone.");if(!ok)return;
  const {data,error}=await db.functions.invoke("delete-account");
  if(error){message("security-message","Account deletion failed: "+error.message,true);return}
  await db.auth.signOut();alert("Your account deletion request was completed.");
};
document.querySelectorAll("[data-board]").forEach(button=>button.onclick=()=>{
  $("student-detail").classList.add("hidden");
  if(activeBoard===button.dataset.board)return;
  activeBoard=button.dataset.board;
  document.querySelectorAll("[data-board]").forEach(item=>item.classList.toggle("active",item===button));
  void renderLeaderboard();
});
async function refreshLeaderboard(){
  const button=$("refresh-leaderboard");if(button.disabled)return;
  const label=button.innerHTML;button.disabled=true;button.setAttribute("aria-busy","true");
  button.innerHTML='<span class="refresh-spinner" aria-hidden="true"></span><span>Refreshing…</span>';
  try{await Promise.all([renderLeaderboard(true),new Promise(resolve=>setTimeout(resolve,450))])}
  finally{button.innerHTML=label;button.disabled=false;button.removeAttribute("aria-busy")}
}
$("refresh-leaderboard").onclick=refreshLeaderboard;
async function getView(view){const {data,error}=await db.from(view).select("*");if(error)throw error;return data||[]}
function rankingTable(rows,scoreKey="average_percentage"){
  if(!rows.length)return '<p class="muted">No rankings yet. At least three opted-in students need a verified score before rankings appear.</p>';
  return `<div class="table-wrap"><table class="leaderboard-ranking-table"><thead><tr><th>Rank</th><th>Student</th><th>Average / change</th><th>Quizzes</th></tr></thead><tbody>${rows.map((r,i)=>`<tr class="leaderboard-member-row" data-public-profile="${esc(r.user_id)}" data-public-rank="${i+1}"><td class="leaderboard-rank-cell"><span class="rank-medal${i>=3?" ordinal-rank":""}" aria-label="Rank ${i+1}">${i===0?"🏆":medal(i+1)}</span></td><td class="leaderboard-student-cell">${leaderboardPerson(r)}</td><td data-label="Average / change">${Number(r[scoreKey]||0).toFixed(1)}%</td><td data-label="Quizzes">${r.quiz_count??r.current_quiz_count??"—"}</td></tr>`).join("")}</tbody></table></div>`;
}
function leaderboardPerson(row){
  const profile=publicProfileVisuals.get(row.user_id);
  const title=avatarTitle(profile);
  const youLabel=row.user_id===currentUser?.id?'<b class="leaderboard-you">(you)</b>':"";
  return `<span class="leaderboard-person">${avatarMarkup(row.display_name,row.user_id,"leader-avatar",profile)}<span class="leaderboard-person-copy"><span class="leaderboard-person-heading"><button class="student-name" type="button">${esc(row.display_name)}</button>${youLabel}</span>${title?`<small style="--title-color:${esc(title.color||"var(--teal)")}">${esc(title.symbol||"")} ${esc(title.name)}</small>`:""}${leaderboardProgress(profile)}</span></span>`;
}
function leaderboardProgress(profile){
  if(!profile)return "";
  const level=Math.max(1,Number(profile.level)||1),xp=Math.max(0,Number(profile.xp)||0);
  return `<small class="leaderboard-xp"><span>Level ${level} ·</span><span>${esc(levelTitleFor(level))} ·</span><span>${xp.toLocaleString()} XP</span></small>`;
}
async function hydratePublicProfileVisuals(rows){
  if(currentProfileRole==="guest")return;
  const now=Date.now();
  const ids=[...new Set(rows.map(row=>row.user_id).filter(id=>{
    if(!id)return false;
    const profile=publicProfileVisuals.get(id);
    if(!profile)return true;
    if(!Number.isFinite(profile.visualsLoadedAt)||now-profile.visualsLoadedAt>=PUBLIC_PROFILE_VISUAL_CACHE_TTL)return true;
    const photo=profile.avatar_storage_path&&profilePhotoUrlCache.get(profile.avatar_storage_path);
    return !!profile.avatar_storage_path&&(!photo||photo.expiresAt<=Date.now()+30000);
  }))];
  if(!ids.length)return;
  try{
    const result=await db.from("member_public_profiles")
      .select("id,display_name,avatar_url,equipped_items,level,xp,school,clinical_interests")
      .in("id",ids);
    if(result.error)throw result.error;
    await Promise.all((result.data||[]).map(async profile=>{
      profile.avatar_storage_path=profilePhotoObjectPath(profile.id,profile.avatar_url);
      try{profile.avatar_url=await signedProfilePhotoUrl(profile.id,profile.avatar_url)}
      catch(error){console.warn("Could not sign a member profile photo.",error);profile.avatar_url=null}
      if(currentProfileRole!=="guest"){
        profile.visualsLoadedAt=Date.now();
        publicProfileVisuals.set(profile.id,profile);
      }
    }));
  }catch(error){console.warn("Could not load leaderboard profile visuals.",error)}
}
async function renderLeaderboard(forceRefresh=false){
  if(currentProfileRole==="guest"||isOfflineMode())return;
  const box=$("leaderboard-content"),board=activeBoard,generation=++leaderboardRenderGeneration;
  const cached=leaderboardHtmlCache.get(board);
  if(cached){
    box.innerHTML=cached.html;
    if(!forceRefresh&&Date.now()-cached.createdAt<LEADERBOARD_CACHE_TTL){
      box.removeAttribute("aria-busy");
      return;
    }
  }else{
    box.innerHTML=loadingMessage("Loading rankings…");
  }
  box.setAttribute("aria-busy","true");
  try{
    const html=await buildLeaderboardMarkup(board);
    if(board!==activeBoard||generation!==leaderboardRenderGeneration)return;
    leaderboardHtmlCache.set(board,{html,createdAt:Date.now()});
    box.innerHTML=html;
  }catch(error){
    if(board!==activeBoard||generation!==leaderboardRenderGeneration)return;
    const detail=esc(error?.message||"Unknown error");
    box.innerHTML=cached
      ?`${cached.html}<p class="muted" role="status">Could not refresh rankings: ${detail}. Showing the last loaded results.</p>`
      :`<p class="muted" role="alert">Could not load rankings: ${detail}</p>`;
  }finally{
    if(board===activeBoard&&generation===leaderboardRenderGeneration)box.removeAttribute("aria-busy");
  }
}
async function buildLeaderboardMarkup(board){
  if(board==="overall"){
    const rows=(await getView("overall_leaderboard")).sort((a,b)=>b.average_percentage-a.average_percentage);
    await hydratePublicProfileVisuals(rows);return rankingTable(rows);
  }
  if(board==="courses"){
    const rows=await getView("course_leaderboard");
    await hydratePublicProfileVisuals(rows);
    return COURSES.map(c=>{const group=rows.filter(r=>r.course===c).sort((a,b)=>b.average_percentage-a.average_percentage);return `<div class="course-board"><h3>${esc(c)}</h3>${group.length?`<ol>${group.map((r,index)=>`<li data-public-profile="${esc(r.user_id)}" data-public-rank="${index+1}"><span class="rank-medal${index>=3?" ordinal-rank":""}" aria-label="Rank ${index+1}">${medal(index+1)}</span> ${leaderboardPerson(r)} — <strong>${Number(r.average_percentage).toFixed(1)}%</strong> (${r.quiz_count} quizzes)</li>`).join("")}</ol>`:'<p class="muted">No qualifying scores.</p>'}</div>`}).join("");
  }
  if(board==="weekly"){
    const rows=(await getView("weekly_leaderboard")).sort((a,b)=>b.average_percentage-a.average_percentage);
    await hydratePublicProfileVisuals(rows);return rankingTable(rows);
  }
  if(board==="improved"){
    const rows=(await getView("most_improved_leaderboard")).sort((a,b)=>b.improvement_percentage_points-a.improvement_percentage_points);
    await hydratePublicProfileVisuals(rows);
    return rows.length?`<div class="table-wrap"><table class="leaderboard-improved-table"><thead><tr><th>Rank</th><th>Student</th><th>Previous avg.</th><th>Current avg.</th><th>Improvement</th></tr></thead><tbody>${rows.map((r,index)=>`<tr class="leaderboard-member-row" data-public-profile="${esc(r.user_id)}" data-public-rank="${index+1}"><td class="leaderboard-rank-cell"><span class="rank-medal${index>=3?" ordinal-rank":""}" aria-label="Rank ${index+1}">${medal(index+1)}</span></td><td class="leaderboard-student-cell">${leaderboardPerson(r)}</td><td data-label="Previous avg.">${Number(r.previous_average).toFixed(1)}%</td><td data-label="Current avg.">${Number(r.current_average).toFixed(1)}%</td><td data-label="Improvement">+${Number(r.improvement_percentage_points).toFixed(1)} points</td></tr>`).join("")}</tbody></table></div>`:'<p class="muted">Not enough verified results in both seven-day periods yet.</p>';
  }
  if(board==="activity"){
    const rows=await getView("recent_group_activity");
    await hydratePublicProfileVisuals(rows);
    return rows.length?`<div class="table-wrap"><table class="leaderboard-activity-table"><thead><tr><th>Student</th><th>Course</th><th>Quiz</th><th>Result</th><th>Date</th></tr></thead><tbody>${rows.sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)).slice(0,20).map(r=>`<tr class="leaderboard-member-row" data-public-profile="${esc(r.user_id)}"><td class="leaderboard-student-cell" data-label="Student">${leaderboardPerson(r)}</td><td data-label="Course">${esc(r.course)}</td><td data-label="Quiz">${esc(r.quiz_title)}</td><td data-label="Result">${Number(r.percentage).toFixed(1)}%</td><td data-label="Date">${esc(formatDate(r.created_at))}</td></tr>`).join("")}</tbody></table></div>`:'<p class="muted">No recent verified activity.</p>';
  }
  throw new Error("Unknown leaderboard section.");
}
const ADMIN_USER_PAGE_SIZE=50;
function renderAdminUsers(){
  const search=$("admin-user-search").value.trim().toLowerCase();
  const rows=adminUserRows.filter(user=>!search||`${user.display_name} ${user.email}`.toLowerCase().includes(search));
  if(!adminUserRows.length){$("admin-user-list").innerHTML='<p class="muted">No accounts found.</p>';return}
  if(!rows.length){$("admin-user-list").innerHTML='<p class="muted">No loaded users match that search. Load more users to search the next page.</p>';return}
  $("admin-user-list").innerHTML=`<div class="table-wrap"><table class="admin-users-table"><thead><tr><th>User</th><th>Email</th><th>Class / year</th><th>Account status</th><th>Last sign-in</th><th>Last website activity</th><th>Actions</th></tr></thead><tbody>${rows.map(user=>{
    const banned=user.banned_until&&new Date(user.banned_until)>new Date();
    const status=banned?`Banned until ${esc(formatDate(user.banned_until))}`:user.email_confirmed_at?"Active":"Invitation pending";
    const lastSignIn=user.last_sign_in_at?formatDateTime(user.last_sign_in_at):"Never";
    const lastActivity=user.last_activity_at?formatDateTime(user.last_activity_at):"No activity recorded";
    const actions=`<button class="button button-outline" type="button" data-user-activity="${esc(user.id)}">Activity</button>${user.is_admin?'<span class="status-pill status-published">Admin protected</span>':`<button class="button button-light" type="button" data-user-ban="${esc(user.id)}" data-banned="${banned}">${banned?"Restore access":"Ban access"}</button><button class="button button-danger" type="button" data-user-delete="${esc(user.id)}">Delete</button>`}`;
    const role=user.role||"member";
    const controls=user.is_admin?"":`<label>Role<select data-user-role="${esc(user.id)}"><option value="member"${role==="member"?" selected":""}>Member</option><option value="guest"${role==="guest"?" selected":""}>Guest</option></select></label><label class="settings-switch"><span>Gems enabled</span><input type="checkbox" data-user-gems="${esc(user.id)}"${user.gems_enabled!==false?" checked":""}${role==="guest"?" disabled":""}></label>`;
    return `<tr><td>${esc(user.display_name||"Student")}</td><td>${esc(user.email)}</td><td>${esc(user.class_name||"—")}</td><td>${esc(status)}${controls}</td><td>${esc(lastSignIn)}</td><td>${esc(lastActivity)}</td><td><div class="admin-actions">${actions}</div></td></tr>`;
  }).join("")}</tbody></table></div>`;
}
function renderAdminLeaderboardControl(user){
  const control=$("admin-user-leaderboard-control");
  if(user.role!=="member"||user.is_admin){
    control.innerHTML=user.role==="guest"
      ?'<p class="muted">Guest accounts are excluded from leaderboards and have no participation control.</p>'
      :"";
    return;
  }
  control.innerHTML=`<div class="admin-member-leaderboard-control">
    <label class="settings-switch"><span>Include this member on the group leaderboard</span>
      <input type="checkbox" data-admin-leaderboard="${esc(user.id)}" ${user.leaderboard_opt_in===true?"checked":""}
        aria-describedby="admin-user-leaderboard-help">
    </label>
    <p id="admin-user-leaderboard-help" class="muted">Only verified results are shown. The leaderboard feature and its eligibility rules still apply.</p>
    <p id="admin-user-leaderboard-status" class="message" role="status"></p>
  </div>`;
}
async function loadAdminUsers(append=false){
  if(!isAdmin)return;
  const button=$("admin-users-refresh"),more=$("admin-users-load-more");
  if(button)button.disabled=true;if(more)more.disabled=true;
  if(!append){adminUserRows=[];adminUserPage=1;adminUsersHaveMore=false;$("admin-user-count").textContent="";$("admin-user-list").innerHTML='<p class="muted">Loading user accounts…</p>'}
  const page=adminUserPage;
  try{
    const {data,error}=await db.functions.invoke("admin-user-management",{body:{action:"list",page,perPage:ADMIN_USER_PAGE_SIZE}});
    if(error)throw error;
    const ids=(data.users||[]).map(user=>user.id);
    let activityByUser=new Map();
    if(ids.length){
      const {data:activity,error:activityError}=await db.rpc("get_admin_user_last_activity",{p_user_ids:ids});
      if(activityError)throw activityError;
      activityByUser=new Map((activity||[]).map(item=>[item.user_id,item.last_activity_at]));
    }
    const pageRows=(data.users||[]).map(user=>({...user,last_activity_at:activityByUser.get(user.id)||null}));
    adminUserRows=append?adminUserRows.concat(pageRows):pageRows;
    adminUserPage=page+1;adminUsersHaveMore=pageRows.length===ADMIN_USER_PAGE_SIZE;
    renderAdminUsers();more.classList.toggle("hidden",!adminUsersHaveMore);
    $("admin-user-count").textContent=`${adminUserRows.length} user${adminUserRows.length===1?"":"s"} loaded${adminUsersHaveMore?"; load more to see the rest":""}.`;
  }catch(error){
    console.error("Could not load admin user accounts.",error);
    if(!append)$("admin-user-list").innerHTML='<p class="muted">Could not load user accounts.</p>';
    $("admin-user-count").textContent="";
    message("admin-user-message","Could not reach admin-user-management. Confirm the latest schema.sql is installed, deploy the function to Supabase project qiwqluwtmpflmekgjiob, and verify your admin_users access. Deploy with: supabase functions deploy admin-user-management --project-ref qiwqluwtmpflmekgjiob. Details: "+error.message,true);
  }finally{if(button)button.disabled=false;if(more)more.disabled=false}
}
async function showAdminUserActivity(userId){
  if(!isAdmin)return;
  const user=adminUserRows.find(item=>item.id===userId);if(!user)return;
  const panel=$("admin-user-activity");panel.classList.remove("hidden");
  $("admin-user-activity-heading").textContent=`Recent activity — ${user.display_name||user.email}`;
  renderAdminLeaderboardControl(user);
  $("admin-user-activity-content").innerHTML='<p class="muted">Loading activity…</p>';
  panel.scrollIntoView({behavior:"smooth",block:"nearest"});
  const cutoff=new Date(Date.now()-29*DAY_MILLISECONDS).toISOString().slice(0,10);
  let eventResult,dailyResult;
  try{
    [eventResult,dailyResult]=await Promise.all([
      db.from("user_activity_log").select("event_type,page,active_seconds,created_at")
        .eq("user_id",userId).order("created_at",{ascending:false}).limit(100),
      db.from("user_activity_daily").select("activity_date,active_seconds,last_active_at,last_page")
        .eq("user_id",userId).gte("activity_date",cutoff).order("activity_date",{ascending:false}).limit(30)
    ]);
  }catch(error){
    console.error("Could not load user activity.",error);
    $("admin-user-activity-content").innerHTML=`<p class="message error">Could not load activity: ${esc(error.message)}</p>`;
    return;
  }
  if(eventResult.error||dailyResult.error){
    const error=eventResult.error||dailyResult.error;
    console.error("Could not load user activity.",error);
    $("admin-user-activity-content").innerHTML=`<p class="message error">Could not load activity: ${esc(error.message)}</p>`;
    return;
  }
  const events=eventResult.data||[],daily=dailyResult.data||[];
  const activeSeconds=daily.reduce((sum,item)=>sum+Number(item.active_seconds||0),0);
  const pageViews=events.filter(item=>item.event_type==="page_view").length;
  const labels={sign_in:"Signed in",page_view:"Visited page",active_time:"Active time",sign_out:"Signed out",page_closed:"Closed page"};
  const eventTable=events.length?`<h4>Sign-ins and page visits</h4><div class="table-wrap"><table><thead><tr><th>When</th><th>Activity</th><th>Page</th></tr></thead><tbody>${events.map(item=>`<tr><td>${esc(formatDateTime(item.created_at))}</td><td>${esc(labels[item.event_type]||item.event_type)}</td><td>${esc(item.page||"—")}</td></tr>`).join("")}</tbody></table></div>`:'<p class="muted">No sign-in or page activity has been recorded yet.</p>';
  const dailyTable=daily.length?`<h4>Active time by day (last 30 days)</h4><div class="table-wrap"><table><thead><tr><th>Date</th><th>Active time</th><th>Last active</th><th>Last page</th></tr></thead><tbody>${daily.map(item=>`<tr><td>${esc(formatDate(`${item.activity_date}T12:00:00Z`,{dateStyle:"medium",timeZone:"UTC"}))}</td><td>${esc(formatDuration(Number(item.active_seconds)*1000))}</td><td>${esc(formatDateTime(item.last_active_at))}</td><td>${esc(item.last_page||"—")}</td></tr>`).join("")}</tbody></table></div>`:'<p class="muted">No visible active time has been recorded in the last 30 days.</p>';
  $("admin-user-activity-content").innerHTML=`<div class="stats-grid"><div class="stat"><strong>${pageViews}</strong><span>Page visits in recent events</span></div><div class="stat"><strong>${esc(formatDuration(activeSeconds*1000))}</strong><span>Active time in last 30 days</span></div><div class="stat"><strong>${events.length}</strong><span>Recent events shown (up to 100)</span></div></div>${eventTable}${dailyTable}`;
}
async function manageAdminUser(action,userId){
  if(!isAdmin)return;
  const user=adminUserRows.find(item=>item.id===userId);if(!user)return;
  if(action==="delete"){
    if(!confirm(`Permanently delete ${user.email} and their associated profile, results, messages and activity? This cannot be undone.`))return;
    const confirmation=prompt(`Type ${user.email} to confirm permanent deletion.`);
    if(confirmation?.trim().toLowerCase()!==user.email.toLowerCase())return;
  }else if(!confirm(action==="ban"
    ?`Ban ${user.email} from signing in? An existing session may remain usable until its access token expires.`
    :`Restore sign-in access for ${user.email}?`))return;
  try{
    const {error}=await db.functions.invoke("admin-user-management",{body:{action,userId}});
    if(error)throw error;
    $("admin-user-activity").classList.add("hidden");
    message("admin-user-message",action==="delete"?"User account permanently deleted.":action==="ban"?"User account banned.":"User access restored.");
    await loadAdminUsers();
  }catch(error){
    console.error(`Could not ${action} user account.`,error);
    message("admin-user-message",`Could not ${action} user: ${error.message}`,true);
  }
}
$("admin-invite-user-form").addEventListener("submit",async event=>{
  event.preventDefault();if(!isAdmin)return;
  const button=$("admin-invite-submit");button.disabled=true;
  message("admin-user-message","Sending invitation…");
  try{
    const {error}=await db.functions.invoke("admin-user-management",{body:{
      action:"invite",email:$("admin-invite-email").value.trim(),
      displayName:$("admin-invite-name").value.trim()
    }});
    if(error)throw error;
    $("admin-invite-user-form").reset();
    message("admin-user-message","Invitation sent. The user can finish setting up their account from the email.");
    await loadAdminUsers();
  }catch(error){
    console.error("Could not invite user.",error);
    message("admin-user-message","Could not send invitation: "+error.message,true);
  }finally{button.disabled=false}
});
$("admin-users-refresh").addEventListener("click",()=>loadAdminUsers());
$("admin-users-load-more").addEventListener("click",()=>loadAdminUsers(true));
$("admin-user-search").addEventListener("input",renderAdminUsers);
$("admin-user-list").addEventListener("change",async event=>{
  const roleSelect=event.target.closest("[data-user-role]");
  const gemsToggle=event.target.closest("[data-user-gems]");
  if(!roleSelect&&!gemsToggle)return;
  const control=roleSelect||gemsToggle;
  const userId=control.dataset.userRole||control.dataset.userGems;
  if(!isAdmin||!userId)return;
  const user=adminUserRows.find(item=>item.id===userId);
  if(!user||user.is_admin)return;
  const role=roleSelect?roleSelect.value:undefined;
  const gemsEnabled=gemsToggle?gemsToggle.checked:undefined;
  const row=control.closest("tr");
  row.querySelectorAll("select,input").forEach(input=>{input.disabled=true});
  try{
    const {data:updatedProfile,error}=await db.rpc("set_user_access",{p_user_id:userId,p_role:role,p_gems_enabled:gemsEnabled});
    if(error)throw error;
    if(!updatedProfile||typeof updatedProfile!=="object")throw new Error("The access update returned no saved values. Apply migration 20 and try again.");
    if((role&&updatedProfile.role!==role)||(gemsEnabled!==undefined&&updatedProfile.gems_enabled!==gemsEnabled)){
      throw new Error(`The database did not confirm the requested access change (role: ${updatedProfile.role}, Gems: ${updatedProfile.gems_enabled?"enabled":"disabled"}).`);
    }
    Object.assign(user,updatedProfile);
    renderAdminUsers();
    const accessChange=role?`Role changed to ${role==="guest"?"Guest":"Member"}`:"Gems setting updated";
    message("admin-user-message",`${accessChange}. The change takes effect for the user at their next sign-in.`);
    await loadAdminUsers();
  }catch(error){
    console.error("Could not update user access.",error);
    if(roleSelect)roleSelect.value=user.role||"member";
    if(gemsToggle)gemsToggle.checked=user.gems_enabled!==false;
    message("admin-user-message",`Could not update user access: ${error.message}`,true);
  }finally{
    row.querySelectorAll("select,input").forEach(input=>{input.disabled=false});
    if(roleSelect?.value==="guest")row.querySelector("[data-user-gems]")?.setAttribute("disabled","");
  }
});
$("admin-user-list").addEventListener("click",event=>{
  const activity=event.target.closest("[data-user-activity]");
  const ban=event.target.closest("[data-user-ban]");
  const remove=event.target.closest("[data-user-delete]");
  if(activity)showAdminUserActivity(activity.dataset.userActivity);
  else if(ban)manageAdminUser(ban.dataset.banned==="true"?"unban":"ban",ban.dataset.userBan);
  else if(remove)manageAdminUser("delete",remove.dataset.userDelete);
});
$("admin-user-activity-close").addEventListener("click",()=>$("admin-user-activity").classList.add("hidden"));
$("admin-user-activity").addEventListener("change",async event=>{
  const toggle=event.target.closest("[data-admin-leaderboard]");
  if(!toggle)return;
  const user=adminUserRows.find(item=>item.id===toggle.dataset.adminLeaderboard);
  if(!isAdmin||!user||user.role!=="member"||user.is_admin){
    if(user)toggle.checked=user.leaderboard_opt_in===true;
    return;
  }
  const enabled=toggle.checked,previous=user.leaderboard_opt_in===true;
  toggle.disabled=true;message("admin-user-leaderboard-status","Saving leaderboard participation…");
  try{
    const {data,error}=await db.rpc("admin_set_member_leaderboard_opt_in",{
      p_user_id:user.id,p_enabled:enabled
    });
    if(error)throw error;
    if(data!==enabled)throw new Error("The database did not confirm the requested leaderboard setting.");
    user.leaderboard_opt_in=enabled;
    message("admin-user-leaderboard-status",enabled
      ?"Member included in leaderboard eligibility."
      :"Member removed from leaderboard eligibility.");
    leaderboardHtmlCache.clear();leaderboardRenderGeneration++;
    if(featureEnabled("leaderboards")){
      if(activeAppPage()==="progress")void renderLeaderboard(true);
      else if(activeAppPage()==="home")void renderHomeLeaderboard();
    }
  }catch(error){
    console.error("Could not update member leaderboard participation.",error);
    toggle.checked=previous;
    message("admin-user-leaderboard-status",`Could not update leaderboard participation: ${error.message}`,true);
  }finally{if(toggle.isConnected)toggle.disabled=false}
});
async function loadAdmin(){
  if(!isAdmin)return;
  restoreAdminTab();
  const {data,error}=await db.rpc("get_admin_summary");
  if(error){$("admin-stats").textContent="Could not load admin statistics: "+error.message;return}
  if(!("group_average" in data)){$("admin-stats").textContent="Could not load the group average. Run the latest schema.sql in the Supabase SQL Editor.";return}
  const groupAverage=data.group_average==null?"—":`${Number(data.group_average).toFixed(1)}%`;
  $("admin-stats").innerHTML=`<div class="stat"><strong>${data.quiz_count}</strong><span>Quizzes</span></div><div class="stat"><strong>${data.resource_count}</strong><span>Resources</span></div><div class="stat"><strong>${data.attempt_count}</strong><span>Recorded attempts</span></div><div class="stat"><strong>${data.student_count}</strong><span>Registered students</span></div><div class="stat"><strong>${groupAverage}</strong><span>Verified group average</span></div>`;
  await Promise.all([loadAdminLists(),loadAdminSchedules(),loadAdminUsers(),loadAchievementAdmin(),loadAdminFeedback(),loadAdminDailyQuestions(),loadAdminDailyQuestionBank()]);
}
let activeAdminTab="overview";
function adminTabStorageKey(){return currentUser?`medstudy:admin-tab:${currentUser.id}`:""}
function activateAdminTab(tabId,{focus=false,persist=false}={}){
  const tabs=[...document.querySelectorAll("[data-admin-tab]")];
  const panels=[...document.querySelectorAll("[data-admin-panel]")];
  if(!tabs.some(tab=>tab.dataset.adminTab===tabId))return false;
  const previousTab=activeAdminTab;
  activeAdminTab=tabId;
  tabs.forEach(tab=>{
    const active=tab.dataset.adminTab===tabId;
    tab.setAttribute("aria-selected",String(active));tab.tabIndex=active?0:-1;
    if(active&&focus)tab.focus();
  });
  panels.forEach(panel=>{
    const active=panel.dataset.adminPanel===tabId;
    panel.hidden=!active;panel.classList.toggle("hidden",!active);
    if(active)animateTabPanel(panel);
  });
  if(previousTab==="anatomy-admin-studio"&&tabId!=="anatomy-admin-studio")window.anatomyExplorerDeactivate?.();
  if(tabId==="anatomy-admin-studio"&&!$("page-admin").classList.contains("hidden"))activateAnatomyAdminStudio();
  if(persist){
    const key=adminTabStorageKey();
    if(key)try{localStorage.setItem(key,tabId)}catch(error){console.warn("Could not save the selected admin tab.",error)}
  }
  return true;
}
function restoreAdminTab(){
  const key=adminTabStorageKey();
  if(!key)return;
  try{
    const saved=localStorage.getItem(key);
    if(saved)activateAdminTab(saved);
  }catch(error){console.warn("Could not restore the selected admin tab.",error)}
}
function initializeAdminTabs(){
  const page=$("page-admin");
  if(!page)return;
  const sections=[...page.querySelectorAll(":scope > details.admin-section")];
  if(!sections.length)return;
  const nav=document.createElement("div");
  nav.className="admin-tabs";nav.setAttribute("role","tablist");nav.setAttribute("aria-label","Admin dashboard sections");
  const content=document.createElement("div");content.className="admin-tab-panels";
  page.insertBefore(nav,sections[0]);page.insertBefore(content,sections[0]);
  sections.forEach((section,index)=>{
    const summary=section.querySelector(":scope > summary");
    const title=summary?.textContent.trim()||`Section ${index+1}`;
    const tabId=title.toLocaleLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||`section-${index+1}`;
    const tab=document.createElement("button");
    tab.type="button";tab.className="admin-tab";tab.id=`admin-tab-${tabId}`;
    tab.dataset.adminTab=tabId;tab.setAttribute("role","tab");tab.setAttribute("aria-controls",`admin-panel-${tabId}`);
    tab.textContent=title;nav.append(tab);
    const panel=document.createElement("section");
    panel.className="admin-tab-panel";panel.id=`admin-panel-${tabId}`;
    panel.dataset.adminPanel=tabId;panel.setAttribute("role","tabpanel");panel.setAttribute("aria-labelledby",tab.id);
    panel.hidden=index!==0;panel.classList.toggle("hidden",index!==0);
    if(index===0){
      section.open=true;section.parentElement.insertBefore(panel,section);panel.append(section);
    }else{
      const heading=document.createElement("h2");heading.className="admin-tab-section-heading";heading.textContent=title;
      const body=document.createElement("div");body.className="admin-tab-section-content";
      [...section.childNodes].forEach(node=>{if(node!==summary)body.append(node)});
      const sectionPanel=document.createElement("section");
      sectionPanel.className="admin-section admin-tab-section";
      sectionPanel.append(heading,body);panel.append(sectionPanel);
      section.parentElement.replaceChild(panel,section);
    }
    content.append(panel);
  });
  nav.addEventListener("click",event=>{
    const tab=event.target.closest("[data-admin-tab]");
    if(tab)activateAdminTab(tab.dataset.adminTab,{persist:true});
  });
  nav.addEventListener("keydown",event=>{
    if(!["ArrowLeft","ArrowRight","Home","End"].includes(event.key))return;
    const tabs=[...nav.querySelectorAll("[data-admin-tab]")],index=tabs.indexOf(document.activeElement);
    if(index<0)return;
    event.preventDefault();
    const next=event.key==="Home"?0:event.key==="End"?tabs.length-1:
      (index+(event.key==="ArrowRight"?1:-1)+tabs.length)%tabs.length;
    activateAdminTab(tabs[next].dataset.adminTab,{focus:true,persist:true});
  });
  activateAdminTab("overview");
}
async function loadAdminFeedback(){
  if(!isAdmin)return;
  const list=$("admin-feedback-list");
  list.innerHTML=loadingMessage("Loading student feedback…");
  const {data,error}=await db.from("student_feedback")
    .select("id,user_id,category,message,created_at")
    .order("created_at",{ascending:false}).limit(50);
  if(error){
    console.error("Could not load student feedback.",error);
    list.textContent="Student feedback could not be loaded.";
    const migrationMissing=(error.code==="PGRST205"||error.code==="42P01")&&/student_feedback/i.test(error.message||"");
    message("admin-feedback-status",migrationMissing
      ?"Could not load feedback because public.student_feedback is missing. Apply supabase/migrations/12_quiz_previews_student_feedback.sql, then refresh feedback."
      :`Could not load feedback: ${error.message}`,true);
    return;
  }
  message("admin-feedback-status",data.length?`${data.length} recent submission${data.length===1?"":"s"} shown.`:"No feedback submissions yet.");
  const categories={suggestion:"Suggestion",bug:"Problem report",content:"Content issue",other:"Other"};
  list.innerHTML=data.map(item=>`<article class="admin-feedback-item"><div class="admin-feedback-meta"><strong>${esc(categories[item.category]||"Feedback")}</strong><time datetime="${esc(item.created_at)}">${esc(formatDateTime(item.created_at))}</time></div><p>${esc(item.message)}</p><small>Account ID: ${esc(item.user_id)}</small></article>`).join("");
}
$("admin-feedback-refresh").addEventListener("click",()=>void loadAdminFeedback());
function clearAdminDailyQuestionForm(){
  $("admin-daily-question-form").reset();
  $("admin-daily-question-id").value="";
  $("admin-daily-question-date").disabled=false;
  $("admin-daily-question-date").min=utcDateKey();
  $("admin-daily-question-date").value=utcDateKey();
  $("admin-daily-question-heading").textContent="Schedule a daily question";
}
async function loadAdminDailyQuestions(){
  if(!isAdmin)return;
  const list=$("admin-daily-question-list");
  $("admin-daily-question-count").textContent="Loading…";
  list.innerHTML=loadingMessage("Loading scheduled questions…");
  const {data,error}=await db.rpc("admin_list_daily_questions");
  if(error){
    console.error("Could not load scheduled daily questions.",error);
    $("admin-daily-question-count").textContent="Unavailable";
    list.innerHTML='<p class="muted">Scheduled questions could not be loaded.</p>';
    message("admin-daily-question-message",`Could not load scheduled questions: ${error.message}`,true);return;
  }
  const rows=Array.isArray(data)?data:[];
  adminDailyQuestions=rows;
  $("admin-daily-question-count").textContent=`${rows.length} ${rows.length===1?"question":"questions"}`;
  if(!rows.length){list.innerHTML='<p class="muted">No daily questions have been scheduled.</p>';return}
  const today=utcDateKey();
  list.innerHTML=rows.map(row=>{
    const past=row.question_date<today,hasResponses=Number(row.response_count)>0;
    const options=["A","B","C","D"].map(key=>`<li><strong>${key}.</strong> ${esc(row.options?.[key]||"")}${row.correct_option===key?' <span class="status-pill status-published">Correct</span>':""}</li>`).join("");
    const actions=past||hasResponses
      ?`<span class="field-help">${past?"Past question · locked":`${Number(row.response_count)} response${Number(row.response_count)===1?"":"s"} · locked`}</span>`
      :`<button class="button button-outline" type="button" data-edit-daily-question="${esc(row.id)}">Edit</button><button class="button button-light" type="button" data-delete-daily-question="${esc(row.id)}">Delete</button>`;
    return `<details class="admin-daily-question-item"><summary><div class="admin-daily-question-meta"><span class="tag">${esc(row.course)}</span>${row.topic&&row.topic!==row.course?`<span class="tag">${esc(row.topic)}</span>`:""}${row.source_bank_id?'<span class="tag">Bank pick</span>':""}<time>${esc(formatDate(`${row.question_date}T12:00:00Z`,{dateStyle:"medium",timeZone:"UTC"}))} UTC</time></div><h3>${esc(row.question)}</h3></summary><div class="admin-daily-question-content"><ol>${options}</ol><p>${esc(row.explanation||"No explanation provided.")}</p><small>${Number(row.response_count)||0} response${Number(row.response_count)===1?"":"s"}</small><div class="admin-actions">${actions}</div></div></details>`;
  }).join("");
}
clearAdminDailyQuestionForm();
 $("admin-daily-question-form").addEventListener("submit",async event=>{
  event.preventDefault();if(!isAdmin)return;
  const questionDate=$("admin-daily-question-date").value,options={
    A:$("admin-daily-option-a").value.trim(),B:$("admin-daily-option-b").value.trim(),
    C:$("admin-daily-option-c").value.trim(),D:$("admin-daily-option-d").value.trim()
  };
  const submit=$("admin-daily-question-form").querySelector('[type="submit"]');
  submit.disabled=true;
  try{
    const {error}=await db.rpc("admin_save_daily_question",{
      p_question_date:questionDate,p_course:$("admin-daily-question-course").value,
      p_question:$("admin-daily-question-text").value.trim(),p_options:options,
      p_correct_option:$("admin-daily-correct-option").value,
      p_explanation:$("admin-daily-explanation").value.trim()
    });
    if(error){message("admin-daily-question-message",error.message,true);return}
    message("admin-daily-question-message","Question of the Day saved.");
    clearAdminDailyQuestionForm();await loadAdminDailyQuestions();
    if(questionDate===utcDateKey())await loadDailyQuestion(true);
  }catch(error){
    console.error("Could not save the Question of the Day.",error);
    message("admin-daily-question-message",`Could not save the question: ${error.message}`,true);
  }finally{submit.disabled=false}
});
$("admin-daily-question-cancel").addEventListener("click",clearAdminDailyQuestionForm);
$("admin-daily-question-list").addEventListener("click",async event=>{
  const edit=event.target.closest("[data-edit-daily-question]"),remove=event.target.closest("[data-delete-daily-question]");
  const questionId=edit?.dataset.editDailyQuestion||remove?.dataset.deleteDailyQuestion;
  if(!questionId)return;
  const row=adminDailyQuestions.find(item=>String(item.id)===String(questionId));
  if(!row)return;
  if(edit){
    $("admin-daily-question-id").value=row.id;
    $("admin-daily-question-date").value=row.question_date;
    $("admin-daily-question-date").disabled=true;
    $("admin-daily-question-course").value=row.course;
    $("admin-daily-question-text").value=row.question;
    $("admin-daily-option-a").value=row.options?.A||"";
    $("admin-daily-option-b").value=row.options?.B||"";
    $("admin-daily-option-c").value=row.options?.C||"";
    $("admin-daily-option-d").value=row.options?.D||"";
    $("admin-daily-correct-option").value=row.correct_option;
    $("admin-daily-explanation").value=row.explanation||"";
    $("admin-daily-question-heading").textContent="Edit scheduled question";
    $("admin-daily-question-form").scrollIntoView({behavior:"smooth"});return;
  }
  if(!confirm("Delete this scheduled question?"))return;
  remove.disabled=true;
  try{
    const {error}=await db.rpc("admin_delete_daily_question",{p_question_id:Number(questionId)});
    if(error)throw error;
    message("admin-daily-question-message","Scheduled question deleted.");
    await loadAdminDailyQuestions();
    if(row.question_date===utcDateKey())await loadDailyQuestion(true);
  }catch(error){
    console.error("Could not delete the scheduled Question of the Day.",error);
    remove.disabled=false;message("admin-daily-question-message",`Could not delete the question: ${error.message}`,true);
  }
});
function clearAdminDailyQuestionBankForm(){
  $("admin-daily-question-bank-form").reset();
  $("admin-daily-question-bank-id").value="";
  configureDailyQuestionBankTopics();
  $("admin-daily-question-bank-enabled").value="true";
}
function configureDailyQuestionBankTopics(){
  const course=$("admin-daily-question-bank-course").value;
  const topic=$("admin-daily-question-bank-topic");
  const options=course==="General Anatomy"
    ?["Gross Anatomy","Embryology","Histology"]
    :[course];
  const previous=topic.value;
  topic.innerHTML=options.map(value=>`<option value="${esc(value)}">${esc(value)}</option>`).join("");
  topic.value=options.includes(previous)?previous:options[0];
}
async function loadAdminDailyQuestionBank(){
  if(!isAdmin)return;
  const list=$("admin-daily-question-bank-list");
  $("admin-daily-question-bank-count").textContent="Loading…";
  list.innerHTML=loadingMessage("Loading question bank…");
  const {data,error}=await db.rpc("admin_list_daily_question_bank");
  if(error){
    console.error("Could not load the daily question bank.",error);
    $("admin-daily-question-bank-count").textContent="Unavailable";
    list.innerHTML='<p class="muted">Question bank could not be loaded.</p>';
    message("admin-daily-question-bank-message",`Could not load the question bank: ${error.message}`,true);return;
  }
  adminDailyQuestionBank=Array.isArray(data)?data:[];
  $("admin-daily-question-bank-count").textContent=`${adminDailyQuestionBank.length} ${adminDailyQuestionBank.length===1?"question":"questions"}`;
  if(!adminDailyQuestionBank.length){list.innerHTML='<p class="muted">No questions are in the bank.</p>';return}
  list.innerHTML=adminDailyQuestionBank.map(row=>{
    const options=["A","B","C","D"].map(key=>`<li><strong>${key}.</strong> ${esc(row.options?.[key]||"")}${row.correct_option===key?' <span class="status-pill status-published">Correct</span>':""}</li>`).join("");
    const enabled=Boolean(row.enabled);
    return `<details class="admin-daily-question-item"><summary><div class="admin-daily-question-meta"><span class="tag">${esc(row.course)}</span>${row.topic&&row.topic!==row.course?`<span class="tag">${esc(row.topic)}</span>`:""}<span class="status-pill ${enabled?"status-published":"status-draft"}">${enabled?"Enabled":"Disabled"}</span></div><h3>${esc(row.question)}</h3></summary><div class="admin-daily-question-content"><ol>${options}</ol><p>${esc(row.explanation||"No explanation provided.")}</p><div class="admin-actions"><button class="button button-outline" type="button" data-edit-daily-question-bank="${esc(row.id)}">Edit</button><button class="button button-light" type="button" data-delete-daily-question-bank="${esc(row.id)}">Delete</button></div></div></details>`;
  }).join("");
}
clearAdminDailyQuestionBankForm();
$("admin-daily-question-bank-form").addEventListener("submit",async event=>{
  event.preventDefault();if(!isAdmin)return;
  const options={
    A:$("admin-daily-question-bank-option-a").value.trim(),B:$("admin-daily-question-bank-option-b").value.trim(),
    C:$("admin-daily-question-bank-option-c").value.trim(),D:$("admin-daily-question-bank-option-d").value.trim()
  };
  const submit=$("admin-daily-question-bank-form").querySelector('[type="submit"]');
  submit.disabled=true;
  try{
    const {error}=await db.rpc("admin_save_daily_question_bank",{
      p_question_id:$("admin-daily-question-bank-id").value?Number($("admin-daily-question-bank-id").value):null,
      p_course:$("admin-daily-question-bank-course").value,
      p_topic:$("admin-daily-question-bank-topic").value,
      p_question:$("admin-daily-question-bank-text").value.trim(),p_options:options,
      p_correct_option:$("admin-daily-question-bank-correct-option").value,
      p_explanation:$("admin-daily-question-bank-explanation").value.trim(),
      p_enabled:$("admin-daily-question-bank-enabled").value==="true"
    });
    if(error){message("admin-daily-question-bank-message",error.message,true);return}
    message("admin-daily-question-bank-message","Question bank entry saved.");
    clearAdminDailyQuestionBankForm();await loadAdminDailyQuestionBank();
  }catch(error){
    console.error("Could not save the daily question bank entry.",error);
    message("admin-daily-question-bank-message",`Could not save the question: ${error.message}`,true);
  }finally{submit.disabled=false}
});
$("admin-daily-question-bank-cancel").addEventListener("click",clearAdminDailyQuestionBankForm);
$("admin-daily-question-bank-course").addEventListener("change",configureDailyQuestionBankTopics);
$("admin-daily-question-bank-list").addEventListener("click",async event=>{
  const edit=event.target.closest("[data-edit-daily-question-bank]");
  const remove=event.target.closest("[data-delete-daily-question-bank]");
  const questionId=edit?.dataset.editDailyQuestionBank||remove?.dataset.deleteDailyQuestionBank;
  if(!questionId)return;
  const row=adminDailyQuestionBank.find(item=>String(item.id)===String(questionId));
  if(!row)return;
  if(edit){
    $("admin-daily-question-bank-id").value=row.id;
    $("admin-daily-question-bank-course").value=row.course;
    configureDailyQuestionBankTopics();
    $("admin-daily-question-bank-topic").value=row.topic||row.course;
    $("admin-daily-question-bank-text").value=row.question;
    $("admin-daily-question-bank-option-a").value=row.options?.A||"";
    $("admin-daily-question-bank-option-b").value=row.options?.B||"";
    $("admin-daily-question-bank-option-c").value=row.options?.C||"";
    $("admin-daily-question-bank-option-d").value=row.options?.D||"";
    $("admin-daily-question-bank-correct-option").value=row.correct_option;
    $("admin-daily-question-bank-explanation").value=row.explanation||"";
    $("admin-daily-question-bank-enabled").value=String(Boolean(row.enabled));
    $("admin-daily-question-bank-form").scrollIntoView({behavior:"smooth"});return;
  }
  if(!confirm("Delete this question bank entry? Any already scheduled daily copy will remain unchanged."))return;
  remove.disabled=true;
  try{
    const {error}=await db.rpc("admin_delete_daily_question_bank",{p_question_id:Number(questionId)});
    if(error)throw error;
    message("admin-daily-question-bank-message","Question bank entry deleted.");
    await loadAdminDailyQuestionBank();
  }catch(error){
    console.error("Could not delete the daily question bank entry.",error);
    message("admin-daily-question-bank-message",`Could not delete the question: ${error.message}`,true);
    remove.disabled=false;
  }
});
async function loadAdminLists(){
  if(!isAdmin)return;
  $("admin-quiz-count").textContent=$("admin-resource-count").textContent="Loading…";
  const [q,r]=await Promise.all([db.rpc("admin_list_quizzes"),db.from("resources").select("*").order("created_at",{ascending:false})]);
  if(q.error||r.error){
    const error=(q.error||r.error).message;
    $("admin-quiz-count").textContent=q.error?"Unavailable":"Not loaded";
    $("admin-resource-count").textContent=r.error?"Unavailable":"Not loaded";
    $("admin-quiz-list").textContent=$("admin-resource-list").textContent=error;return
  }
  adminQuizzes=q.data||[];adminResources=r.data||[];
  $("admin-quiz-count").textContent=`${adminQuizzes.length} ${adminQuizzes.length===1?"quiz":"quizzes"}`;
  $("admin-resource-count").textContent=`${adminResources.length} ${adminResources.length===1?"resource":"resources"}`;
  const render=(row,type)=>{const location=type==="quiz"?row.google_form_url:row.storage_path?row.storage_path.split("/").pop():row.url;
    const quizType=row.is_mock_exam?"Course mock examination":"Practice quiz";
    const schedule=type==="quiz"&&row.scheduled_at?` • Opens ${esc(formatDateTime(row.scheduled_at))}`:"";
    return `<article class="admin-item"><div><h3>${esc(row.title)} <span class="status-pill ${row.is_published?"status-published":"status-draft"}">${row.is_published?(row.scheduled_at&&new Date(row.scheduled_at)>new Date()?"Scheduled":"Published"):"Draft"}</span></h3><p>${esc(row.course)} • ${esc(type==="quiz"?quizType:"Resource")}${schedule} • ${esc(location||"Uploaded document")}</p></div><div class="admin-actions"><button class="button button-outline" data-edit="${type}" data-id="${row.id}">Edit</button><button class="button button-light" data-toggle="${type}" data-id="${row.id}">${row.is_published?"Unpublish":"Publish"}</button><button class="button button-light" data-delete="${type}" data-id="${row.id}">Delete</button></div></article>`;
  };
  $("admin-quiz-list").innerHTML=adminQuizzes.length?adminQuizzes.map(x=>render(x,"quiz")).join(""):'<p class="muted">No quizzes yet.</p>';
  $("admin-resource-list").innerHTML=adminResources.length?adminResources.map(x=>render(x,"resource")).join(""):'<p class="muted">No resources yet.</p>';
}
function asLocalDateTime(value){
  const date=new Date(value),local=new Date(date.getTime()-date.getTimezoneOffset()*60000);
  return local.toISOString().slice(0,16);
}
async function loadAdminSchedules(){
  if(!isAdmin)return;
  const [classes,exams]=await Promise.all([
    db.from("class_timetable").select("*").order("day_of_week").order("start_time"),
    db.from("mb_exams").select("*").order("starts_at")
  ]);
  if(classes.error||exams.error){
    const error=classes.error||exams.error;
    scheduleDataLoaded=false;classSessions=[];mbExams=[];scheduleLoadError=error.message;
    renderExamStudyPlan();renderExamReadiness();renderTimetable();renderExams();
    $("admin-class-list").textContent=$("admin-exam-list").textContent=error.message;
    return;
  }
  scheduleDataLoaded=true;scheduleLoadError=null;classSessions=classes.data||[];mbExams=exams.data||[];
  renderTimetable();renderExams();renderExamStudyPlan();renderExamReadiness();
  $("admin-class-list").innerHTML=classSessions.length?classSessions.map(item=>`<article class="admin-item"><div><h3>${esc(item.title)}</h3><p>${esc(WEEKDAYS[Number(item.day_of_week)-1])} • ${esc(item.course)} • ${esc(formatTime(item.start_time))}–${esc(formatTime(item.end_time))} • ${esc(item.lecturer)}</p></div><div class="admin-actions"><button class="button button-outline" type="button" data-schedule-edit="class" data-id="${item.id}">Edit</button><button class="button button-light" type="button" data-schedule-delete="class" data-id="${item.id}">Delete</button></div></article>`).join(""):'<p class="muted">No classes have been added.</p>';
  $("admin-exam-list").innerHTML=mbExams.length?mbExams.map(item=>`<article class="admin-item"><div><h3>${esc(item.exam_name)} <span class="status-pill status-published">${esc(item.exam_type)}</span></h3><p>${esc(item.course)} • ${esc(formatDateTime(item.starts_at))} to ${esc(formatDateTime(item.ends_at))}</p></div><div class="admin-actions"><button class="button button-outline" type="button" data-schedule-edit="exam" data-id="${item.id}">Edit</button><button class="button button-light" type="button" data-schedule-delete="exam" data-id="${item.id}">Delete</button></div></article>`).join(""):'<p class="muted">No exams have been added.</p>';
}
function clearScheduleForm(type){
  const isClass=type==="class",form=$(isClass?"admin-class-form":"admin-exam-form");
  form.reset();$(isClass?"admin-class-id":"admin-exam-id").value="";
}
$("admin-class-form").addEventListener("submit",async event=>{
  event.preventDefault();if(!isAdmin)return;
  const id=$("admin-class-id").value,start=$("admin-class-start").value,end=$("admin-class-end").value;
  if(end<=start){message("admin-class-message","The end time must be later than the start time.",true);return}
  const row={course:$("admin-class-course").value,day_of_week:Number($("admin-class-day").value),title:$("admin-class-title").value.trim(),lecturer:$("admin-class-lecturer").value.trim(),start_time:start,end_time:end};
  const result=id?await db.from("class_timetable").update(row).eq("id",id):await db.from("class_timetable").insert(row);
  message("admin-class-message",result.error?result.error.message:"Class timetable saved.",!!result.error);
  if(!result.error){clearScheduleForm("class");await loadAdminSchedules();startScheduleNotifications()}
});
$("admin-exam-form").addEventListener("submit",async event=>{
  event.preventDefault();if(!isAdmin)return;
  const id=$("admin-exam-id").value,start=new Date($("admin-exam-start").value),end=new Date($("admin-exam-end").value);
  if(!Number.isFinite(start.getTime())||!Number.isFinite(end.getTime())||end<=start){message("admin-exam-message","The end date and time must be later than the start.",true);return}
  const row={course:$("admin-exam-course").value,exam_name:$("admin-exam-name").value.trim(),exam_type:$("admin-exam-type").value,starts_at:start.toISOString(),ends_at:end.toISOString()};
  const result=id?await db.from("mb_exams").update(row).eq("id",id):await db.from("mb_exams").insert(row);
  message("admin-exam-message",result.error?result.error.message:"Exam period saved.",!!result.error);
  if(!result.error){clearScheduleForm("exam");await loadAdminSchedules();startScheduleNotifications()}
});
$("admin-class-cancel").addEventListener("click",()=>clearScheduleForm("class"));
$("admin-exam-cancel").addEventListener("click",()=>clearScheduleForm("exam"));
$("admin-resource-type").addEventListener("change",()=>{
  const textbook=$("admin-resource-type").value==="textbook",resourceUrl=$("admin-resource-url"),driveUrl=$("admin-resource-drive-url");
  if(textbook&&!driveUrl.value&&resourceUrl.value){driveUrl.value=resourceUrl.value;resourceUrl.value=""}
  else if(!textbook&&!resourceUrl.value&&driveUrl.value){resourceUrl.value=driveUrl.value;driveUrl.value=""}
});
function clearAdminForm(type){
  const quiz=type==="quiz";$(quiz?"admin-quiz-form":"admin-resource-form").reset();$(quiz?"admin-quiz-id":"admin-resource-id").value="";
  $(quiz?"admin-quiz-heading":"admin-resource-heading").textContent=quiz?"Add a quiz":"Add a resource";
  if(quiz)toggleAdminQuizSchedule();
  if(!quiz)$("admin-resource-file-help").textContent="PDF, Word, PowerPoint or text documents up to 50 MB. Videos should be added as links.";
}
function toggleAdminQuizSchedule(){
  const isMockExam=$("admin-quiz-type").value==="mock_exam";
  $("admin-quiz-scheduled-wrap").classList.toggle("hidden",!isMockExam);
  if(!isMockExam)$("admin-quiz-scheduled-at").value="";
}
$("admin-quiz-type").addEventListener("change",toggleAdminQuizSchedule);
toggleAdminQuizSchedule();
$("admin-quiz-form").onsubmit=async e=>{
  e.preventDefault();if(!isAdmin)return;const id=$("admin-quiz-id").value,url=$("admin-quiz-url").value.trim();
  if(!safeUrl(url)){message("admin-quiz-message","Enter a valid http/https URL.",true);return}
  const isMockExam=$("admin-quiz-type").value==="mock_exam",scheduledValue=$("admin-quiz-scheduled-at").value;
  const scheduledAt=scheduledValue?new Date(scheduledValue):null;
  if(scheduledAt&&!Number.isFinite(scheduledAt.getTime())){message("admin-quiz-message","Enter a valid mock-exam availability date and time.",true);return}
  const topics=parseQuizTopics($("admin-quiz-topics").value);
  let questionMappings;
  try{questionMappings=parseQuizQuestionTopicMappings($("admin-quiz-question-topics").value,topics)}
  catch(error){message("admin-quiz-message",error.message,true);return}
  const estimatedTime=parseDurationParts($("admin-quiz-estimated-hours"),$("admin-quiz-estimated-minutes"),600);
  if(estimatedTime.error){message("admin-quiz-message",estimatedTime.error,true);return}
  const row={course:$("admin-quiz-course").value,title:$("admin-quiz-title").value.trim(),description:$("admin-quiz-description").value.trim(),topics,difficulty:$("admin-quiz-difficulty").value,question_count:$("admin-quiz-question-count").value?Number($("admin-quiz-question-count").value):null,estimated_minutes:estimatedTime.minutes,google_form_url:url,google_form_id:$("admin-quiz-form-id").value.trim()||null,is_published:$("admin-quiz-published").checked,is_mock_exam:isMockExam,scheduled_at:scheduledAt?scheduledAt.toISOString():null};
  let quizId=id?Number(id):null,res,previewFieldsSaved=true;
  if(quizId)res=await db.from("quizzes").update(row).eq("id",quizId);
  else{
    res=await db.from("quizzes").insert(row).select("id").single();
    quizId=Number(res.data?.id)||null;
  }
  if(res.error&&missingQuizPreviewColumn(res.error)){
    const {question_count,estimated_minutes,...rowWithoutPreviewFields}=row;
    previewFieldsSaved=false;
    if(quizId)res=await db.from("quizzes").update(rowWithoutPreviewFields).eq("id",quizId);
    else{
      res=await db.from("quizzes").insert(rowWithoutPreviewFields).select("id").single();
      quizId=Number(res.data?.id)||null;
    }
  }
  if(res.error){message("admin-quiz-message",res.error.message,true);return}
  if(!quizId){message("admin-quiz-message","Quiz saved, but its ID could not be confirmed; the hint was not saved.",true);return}
  const topicResult=await db.rpc("admin_save_quiz_question_topics",{p_quiz_id:quizId,p_mappings:questionMappings});
  if(topicResult.error){
    message("admin-quiz-message",`Quiz saved, but question-topic mappings could not be saved: ${topicResult.error.message}`,true);
    await loadAdminLists();await loadContent();return;
  }
  const hintResult=await db.rpc("admin_save_quiz_hint",{p_quiz_id:quizId,p_hint:$("admin-quiz-hint").value});
  if(hintResult.error){
    message("admin-quiz-message",`Quiz saved, but its Hint Pass clue could not be saved: ${hintResult.error.message}`,true);
    await loadAdminLists();await loadContent();return;
  }
  message("admin-quiz-message",previewFieldsSaved
    ?"Quiz and Hint Pass clue saved."
    :"Quiz and Hint Pass clue saved. Question-count and time estimates were not saved because migration 12 is missing.");
  clearAdminForm("quiz");await loadAdminLists();await loadContent();
};
$("admin-quiz-bulk-form").addEventListener("submit",async e=>{
  e.preventDefault();if(!isAdmin)return;
  const selected=[...document.querySelectorAll(".bulk-quiz-course")].filter(row=>row.querySelector(".bulk-course-toggle").checked);
  if(!selected.length){message("bulk-quiz-message","Select at least one course.",true);return}
  const invalidDuration=selected.find(row=>{
    const result=parseDurationParts(row.querySelector('[data-field="estimated-hours"]'),row.querySelector('[data-field="estimated-minutes"]'),600);
    return !!result.error;
  });
  if(invalidDuration){
    const result=parseDurationParts(invalidDuration.querySelector('[data-field="estimated-hours"]'),invalidDuration.querySelector('[data-field="estimated-minutes"]'),600);
    message("bulk-quiz-message",`${invalidDuration.dataset.course}: ${result.error}`,true);return;
  }
  const rows=selected.map(row=>({
    course:row.dataset.course,title:row.querySelector('[data-field="title"]').value.trim(),description:null,
    topics:parseQuizTopics(row.querySelector('[data-field="topics"]').value),
    question_count:row.querySelector('[data-field="question-count"]').value?Number(row.querySelector('[data-field="question-count"]').value):null,
    estimated_minutes:parseDurationParts(row.querySelector('[data-field="estimated-hours"]'),row.querySelector('[data-field="estimated-minutes"]'),600).minutes,
    difficulty:$("bulk-quiz-difficulty").value,google_form_url:row.querySelector('[data-field="url"]').value.trim(),
  google_form_id:row.querySelector('[data-field="form-id"]').value.trim()||null,is_published:$("bulk-quiz-published").checked,
  is_mock_exam:false,scheduled_at:null
  }));
  const invalid=rows.find(row=>!row.title||!safeUrl(row.google_form_url));
  if(invalid){message("bulk-quiz-message",`Enter a title and valid https/http form URL for ${invalid.course}.`,true);return}
  const submit=$("admin-quiz-bulk-form").querySelector('[type="submit"]');
  submit.disabled=true;message("bulk-quiz-message",`Creating ${rows.length} quizzes…`);
  try{
    let result=await db.from("quizzes").insert(rows).select("id,course");
    let previewFieldsSaved=true;
    if(result.error&&missingQuizPreviewColumn(result.error)){
      const rowsWithoutPreviewFields=rows.map(({question_count,estimated_minutes,...row})=>row);
      result=await db.from("quizzes").insert(rowsWithoutPreviewFields).select("id,course");
      previewFieldsSaved=false;
    }
    if(result.error){message("bulk-quiz-message",result.error.message,true);return}
    if(!Array.isArray(result.data)||result.data.length!==rows.length){
      console.error("Bulk quiz creation returned an unexpected number of inserted rows.",{expected:rows.length,created:result.data?.length});
      message("bulk-quiz-message",`The database confirmed ${result.data?.length||0} of ${rows.length} quizzes. Refresh the lists before retrying to avoid duplicate entries.`,true);
      await loadAdminLists();await loadContent();return;
    }
    $("admin-quiz-bulk-form").reset();renderBulkQuizRows();
    message("bulk-quiz-message",previewFieldsSaved
      ?`${result.data.length} quizzes created and confirmed.`
      :`${result.data.length} quizzes created and confirmed. Question-count and time estimates were not saved because migration 12 is missing.`);
    await loadAdminLists();await loadContent();
  }catch(error){message("bulk-quiz-message","Could not create quizzes: "+error.message,true)}
  finally{submit.disabled=false}
});
$("admin-notification-form").addEventListener("submit",async event=>{
  event.preventDefault();if(!isAdmin)return;
  const title=$("admin-notification-title").value.trim(),body=$("admin-notification-body").value.trim();
  if(!title||!body){message("admin-notification-message","Enter both a title and a message.",true);return}
  const submit=$("admin-notification-form").querySelector('[type="submit"]');
  submit.disabled=true;message("admin-notification-message","Sending announcement…");
  try{
    const {error}=await db.from("notifications").insert({title,body});
    if(error){message("admin-notification-message",error.message,true);return}
    $("admin-notification-form").reset();
    let pushData=null,pushError=null;
    try{
      const {data:{session},error:sessionError}=await db.auth.getSession();
      if(sessionError)throw sessionError;
      if(!session?.access_token)throw new Error("Your admin session is missing. Sign out and sign in again.");
      const result=await db.functions.invoke("process-web-push",{
        headers:{Authorization:`Bearer ${session.access_token}`}
      });
      pushData=result.data;pushError=result.error;
    }catch(error){pushError=error}
    const refreshed=await loadNotifications();
    if(pushError){
      console.error("Announcement was saved, but device notifications were not processed.",pushError);
      let pushErrorMessage=pushError.message||String(pushError);
      const errorResponse=pushError&&typeof pushError==="object"&&"context" in pushError?pushError.context:null;
      if(errorResponse instanceof Response){
        try{
          const responseBody=await errorResponse.clone().json();
          const serverMessage=responseBody&&typeof responseBody==="object"
            ?responseBody.error||responseBody.message
            :null;
          if(typeof serverMessage==="string"&&serverMessage.trim())pushErrorMessage=serverMessage.trim();
        }catch(parseError){console.warn("Could not read the Edge Function error response.",parseError)}
        pushErrorMessage+=` (HTTP ${errorResponse.status})`;
      }
      message("admin-notification-message",`Announcement sent to the in-app centre, but device notifications could not be processed: ${pushErrorMessage}`,true);
      return;
    }
    const sent=Number(pushData?.sent)||0,failed=Number(pushData?.failed)||0;
    const skipped=Number(pushData?.skipped)||0,processed=Number(pushData?.processed)||0;
    const delivery=sent
      ?` Device alerts sent to ${sent} device${sent===1?"":"s"}.`
      :processed
        ?` No device alerts were sent from ${processed} queued alert${processed===1?"":"s"}.`
        :" No eligible devices were queued for this announcement.";
    const skippedSummary=skipped
      ?` ${skipped} queued device alert${skipped===1?" was":"s were"} skipped because the device or account preference is off.`
      :"";
    const failures=failed?` ${failed} device${failed===1?"":"s"} could not be reached.`:"";
    message("admin-notification-message",refreshed
      ?`Announcement sent to everyone. It will be available for 7 days.${delivery}${skippedSummary}${failures}`
      :`Announcement was sent, but the notification list could not be refreshed.${delivery}${skippedSummary}${failures}`,!refreshed||failed>0||skipped>0);
  }catch(error){message("admin-notification-message","Could not send announcement: "+error.message,true)}
  finally{submit.disabled=false}
});
$("admin-reset-all-study-data").addEventListener("click",async()=>{
  if(!isAdmin)return;
  if(!confirm("This permanently deletes every user's web activity, active-time totals, study streak and quiz results. Profiles, accounts and study content will remain."))return;
  if(prompt("Type RESET ALL STUDY DATA to confirm.")?.trim()!=="RESET ALL STUDY DATA")return;
  const button=$("admin-reset-all-study-data");button.disabled=true;
  let resetCompleted=false;
  message("admin-reset-data-message","Resetting study data for all users…");
  try{
    const {data,error}=await db.rpc("admin_reset_all_study_data");
    if(error)throw error;
    const row=Array.isArray(data)?data[0]:data;
    if(!row?.reset_at)throw new Error("The reset completed without returning its reset timestamp.");
    resetCompleted=true;
    applyActivityResetMarker(row.reset_at,true);
    attempts=[];renderPersonalStats();
    if(featureEnabled("leaderboards")){void renderLeaderboard();void renderHomeLeaderboard()}
    $("admin-user-activity").classList.add("hidden");
    adminUserRows.forEach(user=>user.last_activity_at=null);renderAdminUsers();
    void loadAdmin();
    message("admin-reset-data-message",`Reset complete: ${formatResetCount(row,"activity_events_deleted","activity event")}, ${formatResetCount(row,"active_time_days_deleted","active-time total")}, ${formatResetCount(row,"streaks_deleted","streak")} and ${formatResetCount(row,"quiz_results_deleted","quiz result")} cleared for all users.`);
  }catch(error){
    console.error("Could not reset study data for all users.",error);
    const detail=error.code==="PGRST202"?"Run the latest schema.sql in Supabase first. "+error.message:error.message;
    message("admin-reset-data-message",resetCompleted?"All user data was reset, but the dashboard could not refresh: "+error.message:"Could not reset all users' data: "+detail,true);
  }finally{button.disabled=false}
});
$("admin-notifications-clear").addEventListener("click",async()=>{
  if(!isAdmin)return;
  if(!confirm("This permanently deletes every shared announcement and tells all signed-in users to clear saved class/exam reminders at their next notification-centre sync."))return;
  if(prompt("Type CLEAR ALL NOTIFICATIONS to confirm.")?.trim()!=="CLEAR ALL NOTIFICATIONS")return;
  const button=$("admin-notifications-clear");button.disabled=true;
  let resetCompleted=false;
  message("admin-notification-reset-message","Clearing notification centres…");
  try{
    const {data,error}=await db.rpc("admin_clear_notifications");
    if(error)throw error;
    const row=Array.isArray(data)?data[0]:data;
    if(!row?.reminders_reset_at)throw new Error("Notifications were cleared without returning the reminder reset marker.");
    resetCompleted=true;
    applyNotificationResetMarker(row.reminders_reset_at,true);
    const refreshed=await loadNotifications();
    message("admin-notification-reset-message",refreshed
      ?`Cleared ${formatResetCount(row,"announcements_deleted","shared announcement")}. Saved class/exam reminders will clear for users the next time their centre syncs.`
      :"Notifications were cleared, but this centre could not refresh. Try Refresh.",!refreshed);
  }catch(error){
    console.error("Could not clear notification centres.",error);
    const detail=error.code==="PGRST202"?"Run the latest schema.sql in Supabase first. "+error.message:error.message;
    message("admin-notification-reset-message",resetCompleted?"Notifications were cleared, but the centre could not refresh: "+error.message:"Could not clear notification centres: "+detail,true);
  }finally{button.disabled=false}
});
const DOCUMENT_TYPES={
  pdf:"application/pdf",doc:"application/msword",
  docx:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ppt:"application/vnd.ms-powerpoint",
  pptx:"application/vnd.openxmlformats-officedocument.presentationml.presentation",
  txt:"text/plain",rtf:"application/rtf"
};
async function removeUploadedDocument(path){
  return await db.storage.from(DOCUMENT_BUCKET).remove([path]);
}
$("admin-resource-form").onsubmit=async e=>{
  e.preventDefault();if(!isAdmin)return;
  const id=$("admin-resource-id").value,urlInput=$("admin-resource-url").value.trim(),driveUrlInput=$("admin-resource-drive-url").value.trim(),file=$("admin-resource-file").files[0]||null;
  const existing=id?adminResources.find(item=>String(item.id)===id):null,type=$("admin-resource-type").value;
  if(type==="textbook"&&urlInput&&driveUrlInput){message("admin-resource-message","Use either the resource URL or the Google Drive textbook link, not both.",true);return}
  if(type!=="textbook"&&driveUrlInput){message("admin-resource-message","Use the Google Drive textbook link only for textbook resources.",true);return}
  const resourceUrl=type==="textbook"?driveUrlInput||urlInput:urlInput;
  if(type==="video"&&(file||(existing?.storage_path&&!resourceUrl))){message("admin-resource-message","Video resources must be added as a video URL.",true);return}
  if(file){
    const extension=(file.name.split(".").pop()||"").toLowerCase();
    if(!DOCUMENT_TYPES[extension]||file.size===0||file.size>50*1024*1024){message("admin-resource-message","Choose a non-empty PDF, Word, PowerPoint or text document no larger than 50 MB.",true);return}
  }
  if(!file&&resourceUrl&&!safeUrl(resourceUrl)){message("admin-resource-message","Enter a valid http/https URL.",true);return}
  if(!file&&!resourceUrl&&!existing?.storage_path){message("admin-resource-message","Enter a resource URL or choose a document to upload.",true);return}
  const oldStoragePath=existing?.storage_path||null;
  let storagePath=oldStoragePath&&!resourceUrl?oldStoragePath:null,uploadedPath=null;
  const submit=$("admin-resource-form").querySelector('[type="submit"]');submit.disabled=true;
  let resourceSaved=false;
  try{
    if(file){
      const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,"_").slice(-100),path=`${currentUser.id}/${Date.now()}-${Math.random().toString(36).slice(2,8)}-${safeName}`;
      const {error}=await db.storage.from(DOCUMENT_BUCKET).upload(path,file,{contentType:DOCUMENT_TYPES[file.name.split(".").pop().toLowerCase()],upsert:false});
      if(error){message("admin-resource-message",error.message,true);return}
      storagePath=path;uploadedPath=path;
    }
    const row={
      course:$("admin-resource-course").value,title:$("admin-resource-title").value.trim(),description:$("admin-resource-description").value.trim(),
      resource_type:type,url:storagePath?null:resourceUrl||null,storage_path:storagePath,is_published:$("admin-resource-published").checked
    };
    const res=id?await db.from("resources").update(row).eq("id",id):await db.from("resources").insert(row);
    if(res.error){
      let errorText=res.error.message;
      if(uploadedPath){const cleanup=await removeUploadedDocument(uploadedPath);if(cleanup.error){console.error(cleanup.error);errorText+=" Uploaded file cleanup failed: "+cleanup.error.message}}
      message("admin-resource-message",errorText,true);return
    }
    resourceSaved=true;
    if(oldStoragePath&&oldStoragePath!==storagePath){
      const cleanup=await removeUploadedDocument(oldStoragePath);
      if(cleanup.error){console.error(cleanup.error);message("admin-resource-message","Resource saved, but the previous uploaded document could not be removed: "+cleanup.error.message,true)}
      else message("admin-resource-message","Resource saved.");
    }else message("admin-resource-message","Resource saved.");
    clearAdminForm("resource");await loadAdminLists();await loadContent();
  }catch(error){
    let errorText="Could not save resource: "+error.message;
    if(uploadedPath&&!resourceSaved){
      const cleanup=await removeUploadedDocument(uploadedPath);
      if(cleanup.error){console.error(cleanup.error);errorText+=" Uploaded file cleanup failed: "+cleanup.error.message}
    }
    message("admin-resource-message",errorText,true);
  }finally{submit.disabled=false}
};
$("admin-quiz-cancel").onclick=()=>clearAdminForm("quiz");$("admin-resource-cancel").onclick=()=>clearAdminForm("resource");$("admin-refresh").onclick=loadAdminLists;
$("page-admin").addEventListener("click",async e=>{
  const scheduleEdit=e.target.closest("[data-schedule-edit]"),scheduleDelete=e.target.closest("[data-schedule-delete]");
  if(scheduleEdit){
    const type=scheduleEdit.dataset.scheduleEdit,isClass=type==="class",rows=isClass?classSessions:mbExams;
    const item=rows.find(row=>String(row.id)===scheduleEdit.dataset.id);if(!item)return;
    if(isClass){
      $("admin-class-id").value=item.id;$("admin-class-course").value=item.course;$("admin-class-day").value=item.day_of_week;
      $("admin-class-title").value=item.title;$("admin-class-lecturer").value=item.lecturer;
      $("admin-class-start").value=item.start_time.slice(0,5);$("admin-class-end").value=item.end_time.slice(0,5);
      $("admin-class-form").scrollIntoView({behavior:"smooth"});
    }else{
      $("admin-exam-id").value=item.id;$("admin-exam-course").value=item.course;$("admin-exam-name").value=item.exam_name;
      $("admin-exam-type").value=item.exam_type;$("admin-exam-start").value=asLocalDateTime(item.starts_at);
      $("admin-exam-end").value=asLocalDateTime(item.ends_at);$("admin-exam-form").scrollIntoView({behavior:"smooth"});
    }
    return;
  }
  if(scheduleDelete){
    const type=scheduleDelete.dataset.scheduleDelete,isClass=type==="class",table=isClass?"class_timetable":"mb_exams";
    if(!confirm(`Delete this ${isClass?"class":"exam"} schedule?`))return;
    scheduleDelete.disabled=true;
    const {error}=await db.from(table).delete().eq("id",scheduleDelete.dataset.id);
    if(error){scheduleDelete.disabled=false;message(isClass?"admin-class-message":"admin-exam-message",error.message,true);return}
    message(isClass?"admin-class-message":"admin-exam-message",`${isClass?"Class":"Exam"} schedule deleted.`);
    await loadAdminSchedules();return;
  }
  const edit=e.target.closest("[data-edit]"),toggle=e.target.closest("[data-toggle]"),del=e.target.closest("[data-delete]");
  if(edit){
    const quiz=edit.dataset.edit==="quiz",row=(quiz?adminQuizzes:adminResources).find(x=>String(x.id)===edit.dataset.id);if(!row)return;
    if(quiz){$("admin-quiz-id").value=row.id;$("admin-quiz-course").value=row.course;$("admin-quiz-title").value=row.title;$("admin-quiz-description").value=row.description||"";$("admin-quiz-hint").value=row.hint||"";$("admin-quiz-topics").value=Array.isArray(row.topics)?row.topics.join(", "):"";$("admin-quiz-question-topics").value="";void loadAdminQuestionTopics(row.id);$("admin-quiz-question-count").value=row.question_count||"";const estimatedMinutes=Number(row.estimated_minutes)||0;$("admin-quiz-estimated-hours").value=estimatedMinutes?String(Math.floor(estimatedMinutes/60)):"";$("admin-quiz-estimated-minutes").value=estimatedMinutes?String(estimatedMinutes%60):"";$("admin-quiz-difficulty").value=row.difficulty||"Practice";$("admin-quiz-url").value=row.google_form_url;$("admin-quiz-form-id").value=row.google_form_id||"";$("admin-quiz-published").checked=row.is_published;$("admin-quiz-type").value=row.is_mock_exam?"mock_exam":"quiz";toggleAdminQuizSchedule();$("admin-quiz-scheduled-at").value=row.scheduled_at?asLocalDateTime(row.scheduled_at):"";$("admin-quiz-heading").textContent=row.is_mock_exam?"Edit course mock examination":"Edit quiz";$("admin-quiz-form").scrollIntoView({behavior:"smooth"})}
    else{$("admin-resource-id").value=row.id;$("admin-resource-course").value=row.course;$("admin-resource-title").value=row.title;$("admin-resource-description").value=row.description||"";$("admin-resource-type").value=row.resource_type;$("admin-resource-url").value=row.resource_type==="textbook"?"":row.url||"";$("admin-resource-drive-url").value=row.resource_type==="textbook"?row.url||"":"";$("admin-resource-file-help").textContent=row.storage_path?`Current document: ${row.storage_path.split("/").pop()}. Leave empty to keep it, or select a replacement.`:"PDF, Word, PowerPoint or text documents up to 50 MB. Videos should be added as links.";$("admin-resource-published").checked=row.is_published;$("admin-resource-heading").textContent="Edit resource";$("admin-resource-form").scrollIntoView({behavior:"smooth"})}
  }
  if(toggle){const type=toggle.dataset.toggle,table=type==="quiz"?"quizzes":"resources",rows=type==="quiz"?adminQuizzes:adminResources,row=rows.find(x=>String(x.id)===toggle.dataset.id);if(!row)return;
    const {error}=await db.from(table).update({is_published:!row.is_published}).eq("id",row.id);if(error)alert(error.message);else{await loadAdminLists();await loadContent()}}
  if(del){const type=del.dataset.delete,table=type==="quiz"?"quizzes":"resources",row=(type==="quiz"?adminQuizzes:adminResources).find(x=>String(x.id)===del.dataset.id);if(!confirm("Delete this item permanently?"))return;const {error}=await db.from(table).delete().eq("id",del.dataset.id);if(error)alert(error.message);else{
    if(type==="resource"&&row?.storage_path){const cleanup=await removeUploadedDocument(row.storage_path);if(cleanup.error)alert("Resource deleted, but its uploaded document could not be removed: "+cleanup.error.message)}
    await loadAdminLists();await loadContent()
  }}
});
const plannerDayNames=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
let studySchedules=[],flashcardDecks=[],activeFlashcardDeckId=null,activeFlashcardDeckTitle="",flashcardIndex=0,flashcardCards=[],editingFlashcardId=null;
function setScheduleView(view){
  document.querySelectorAll("[data-schedule-view]").forEach(button=>{
    const active=button.dataset.scheduleView===view;button.classList.toggle("active",active);button.setAttribute("aria-selected",String(active));
  });
  const create=view==="create";
  $("study-schedule-create-view").classList.toggle("hidden",!create);$("study-schedule-create-view").hidden=!create;
  $("study-schedule-view").classList.toggle("hidden",create);$("study-schedule-view").hidden=create;
}
function resetStudyScheduleForm(){
  $("study-schedule-form").reset();$("study-schedule-id").value="";
  $("study-schedule-submit").textContent="Add study block";$("study-schedule-cancel").classList.add("hidden");
}
async function loadStudySchedules(){
  if(!currentUser||currentProfileRole==="guest")return;
  const userId=currentUser.id;
  if(isOfflineMode()){
    try{
      const snapshot=await loadOfflineSnapshot("study-schedules",userId);
      studySchedules=Array.isArray(snapshot?.value)?snapshot.value:[];
      showOfflineSnapshotAge(snapshot);
      renderStudyScheduleGrid();
      if(!snapshot)message("study-schedule-status","No saved study timetable is available offline yet.",true);
    }catch(error){console.error("Could not restore the saved study timetable.",error);message("study-schedule-status",error.message,true)}
    return;
  }
  const {data,error}=await db.from("study_schedules").select("*").eq("user_id",currentUser.id).order("day_of_week").order("start_time");
  if(currentUser?.id!==userId)return;
  if(error){
    if(isOfflineMode()){
      try{
        const snapshot=await loadOfflineSnapshot("study-schedules",userId);
        if(snapshot){studySchedules=Array.isArray(snapshot.value)?snapshot.value:[];showOfflineSnapshotAge(snapshot);renderStudyScheduleGrid();return}
      }catch(cacheError){console.error("Could not restore the saved study timetable.",cacheError)}
    }
    message("study-schedule-status",error.message,true);return
  }
  studySchedules=data||[];
  void saveOfflineSnapshot("study-schedules",studySchedules,userId).catch(cacheError=>console.warn("Could not save the study timetable for offline viewing.",cacheError));
  renderStudyScheduleGrid();
}
function renderStudyScheduleGrid(){
  $("study-schedule-grid").innerHTML=studySchedules.length?studySchedules.map(row=>{
    const color=/^#[0-9a-f]{6}$/i.test(row.color||"")?row.color:"#087f8c";
    return `<tr class="${row.completed?"is-complete":""}" style="--schedule-color:${color}">
      <td><span class="schedule-color-mark" aria-hidden="true"></span>${esc(plannerDayNames[Number(row.day_of_week)]||"Unknown")}</td>
      <td>${esc(String(row.start_time||"").slice(0,5))}–${esc(String(row.end_time||"").slice(0,5))}</td>
      <td>${esc(row.subject)}</td>
      <td><label class="schedule-status-check"><input type="checkbox" data-schedule-complete="${esc(row.id)}"${row.completed?" checked":""}${isOfflineMode()?" disabled":""}> Complete</label></td>
      <td><button class="text-button" type="button" data-schedule-edit="${esc(row.id)}"${isOfflineMode()?" disabled":""}>Edit</button> <button class="text-button" type="button" data-schedule-delete="${esc(row.id)}"${isOfflineMode()?" disabled":""}>Delete</button></td>
    </tr>`;
  }).join(""):'<tr><td colspan="5" class="muted">No study blocks yet. Create a timetable entry to see it here.</td></tr>';
}
$("study-schedule-form").addEventListener("submit",async event=>{
  event.preventDefault();
  if(!currentUser||currentProfileRole==="guest")return;
  if(isOfflineMode()){message("study-schedule-status","Editing your study timetable needs an internet connection.",true);return}
  if($("schedule-end").value<=$("schedule-start").value){message("study-schedule-status","End time must be after start time.",true);return}
  const row={subject:$("schedule-subject").value.trim(),day_of_week:Number($("schedule-day").value),
    start_time:$("schedule-start").value,end_time:$("schedule-end").value,color:$("schedule-color").value,
    notification_enabled:$("schedule-notifications").checked};
  const id=$("study-schedule-id").value;
  const result=id
    ?await db.from("study_schedules").update(row).eq("id",id)
    :await db.from("study_schedules").insert({...row,user_id:currentUser.id});
  const {error}=result;
  if(error){message("study-schedule-status",error.message,true);return}
  resetStudyScheduleForm();message("study-schedule-status",id?"Study block updated.":"Study block saved.");
  await loadStudySchedules();setScheduleView("view");
});
document.querySelectorAll("[data-schedule-view]").forEach(button=>button.addEventListener("click",()=>setScheduleView(button.dataset.scheduleView)));
$("study-schedule-cancel").addEventListener("click",resetStudyScheduleForm);
async function loadFlashcardCards(deckId){
  const userId=currentUser?.id;
  if(isOfflineMode()){
    try{
      const snapshot=await loadOfflineSnapshot(`flashcards-${deckId}`,userId);
      if(currentUser?.id!==userId)return false;
      flashcardCards=Array.isArray(snapshot?.value)?snapshot.value:[];
      showOfflineSnapshotAge(snapshot);
      if(!snapshot)message("flashcard-status","No saved cards are available offline yet.",true);
      return !!snapshot;
    }catch(error){console.error("Could not restore saved flashcards.",error);message("flashcard-status",error.message,true);return false}
  }
  const {data,error}=await db.from("flashcards").select("*").eq("deck_id",deckId).order("created_at");
  if(currentUser?.id!==userId)return false;
  if(error){
    if(isOfflineMode()){
      try{
        const snapshot=await loadOfflineSnapshot(`flashcards-${deckId}`,userId);
        if(currentUser?.id!==userId)return false;
        if(snapshot){flashcardCards=Array.isArray(snapshot.value)?snapshot.value:[];return true}
      }catch(cacheError){console.error("Could not restore saved flashcards.",cacheError)}
    }
    message("flashcard-status",error.message,true);return false
  }
  flashcardCards=data||[];
  void saveOfflineSnapshot(`flashcards-${deckId}`,flashcardCards,userId).catch(cacheError=>console.warn("Could not save flashcards for offline use.",cacheError));
  return true;
}
function setFlashcardView(view){
  document.querySelectorAll("[data-flashcard-view]").forEach(button=>{
    const active=button.dataset.flashcardView===view;button.classList.toggle("active",active);button.setAttribute("aria-selected",String(active));
  });
  const create=view==="create";
  $("flashcard-create-view").classList.toggle("hidden",!create);$("flashcard-create-view").hidden=!create;
  $("flashcard-my-view").classList.toggle("hidden",create);$("flashcard-my-view").hidden=create;
}
function resetFlashcardDeckEditor(){
  $("flashcard-deck-form").reset();$("flashcard-deck-id").value="";
  $("flashcard-deck-submit").textContent=`Create deck · ${FLASHCARD_DECK_GEM_COST} Gems`;
  $("flashcard-deck-cancel").classList.add("hidden");
}
$("flashcard-deck-cancel").addEventListener("click",resetFlashcardDeckEditor);
function renderFlashcardBuilder(){
  const panel=$("flashcard-create-panel");
  if(!activeFlashcardDeckId){panel.classList.add("hidden");panel.hidden=true;return}
  panel.classList.remove("hidden");panel.hidden=false;
  $("flashcard-create-heading").textContent=`Add cards to ${activeFlashcardDeckTitle}`;
  $("flashcard-created-card-list").innerHTML=flashcardCards.length?`<h4>${flashcardCards.length} saved card${flashcardCards.length===1?"":"s"}</h4>`+flashcardCards.map((card,index)=>`
    <article class="flashcard-created-card">
      <div class="flashcard-created-card-content"><span class="flashcard-card-number">Card ${index+1}</span><strong>${esc(card.front)}</strong><p>${esc(card.back)}</p></div>
      <div class="flashcard-card-actions">
        <button class="button button-outline" type="button" data-edit-card="${esc(card.id)}" aria-label="Edit flashcard ${index+1}"${isOfflineMode()?" disabled":""}>Edit</button>
        <button class="button button-light flashcard-card-delete" type="button" data-delete-card="${esc(card.id)}" aria-label="Delete flashcard ${index+1}"${isOfflineMode()?" disabled":""}>Delete</button>
      </div>
    </article>`).join(""):'<p class="muted">No cards yet. Add your first question and answer above.</p>';
}
function resetFlashcardCardEditor(){
  editingFlashcardId=null;
  $("flashcard-add-form").reset();
  $("flashcard-add-submit").textContent="Add card · Free";
  $("flashcard-edit-cancel").classList.add("hidden");
}
async function loadFlashcardDecks(){
  if(!currentUser||currentProfileRole==="guest")return;
  const userId=currentUser.id;
  let data,error;
  if(isOfflineMode()){
    try{
      const snapshot=await loadOfflineSnapshot("flashcard-decks",userId);
      if(currentUser?.id!==userId)return;
      data=snapshot?.value||[];
      showOfflineSnapshotAge(snapshot);
      if(!snapshot)message("flashcard-status","No saved flashcard decks are available offline yet.",true);
    }
    catch(cacheError){console.error("Could not restore saved flashcard decks.",cacheError);message("flashcard-status",cacheError.message,true);return}
  }else{
    ({data,error}=await db.from("flashcard_decks").select("*").eq("user_id",userId).order("created_at",{ascending:false}));
    if(error){
      if(isOfflineMode()){
        try{data=(await loadOfflineSnapshot("flashcard-decks",userId))?.value||[]}
        catch(cacheError){console.error("Could not restore saved flashcard decks.",cacheError)}
      }
      if(!data){message("flashcard-status",error.message,true);return}
    }else void saveOfflineSnapshot("flashcard-decks",data||[],userId).catch(cacheError=>console.warn("Could not save flashcard decks for offline use.",cacheError));
  }
  flashcardDecks=data||[];
  $("flashcard-deck-list").innerHTML=flashcardDecks.length?flashcardDecks.map(deck=>`
    <article class="flashcard-deck">
      <div><span class="tag">${esc(deck.subject||"Other")}</span><h3>${esc(deck.title)}</h3><p>${esc(deck.description||"Custom medical flashcards")}</p></div>
      <div class="flashcard-deck-actions">
        <button class="button button-primary" type="button" data-study-deck="${esc(deck.id)}">Study</button>
        <button class="button button-outline" type="button" data-edit-deck="${esc(deck.id)}" ${isOfflineMode()?"disabled":""}>Edit</button>
        <button class="button button-light" type="button" data-delete-deck="${esc(deck.id)}" ${isOfflineMode()?"disabled":""}>Delete</button>
      </div>
    </article>`).join(""):'<p class="muted">No saved decks yet. Create a deck for 5 Gems to get started.</p>';
}
$("flashcard-deck-form").addEventListener("submit",async event=>{
  event.preventDefault();
  if(!currentUser||currentProfileRole==="guest")return;
  if(isOfflineMode()){message("flashcard-status","Creating or editing decks needs an internet connection.",true);return}
  const id=$("flashcard-deck-id").value,title=$("flashcard-deck-title").value.trim(),
    subject=$("flashcard-deck-subject").value,description=$("flashcard-deck-description").value.trim()||null;
  if(id){
    const {error}=await db.from("flashcard_decks").update({title,subject,description}).eq("id",id);
    if(error){message("flashcard-status",error.message,true);return}
    activeFlashcardDeckTitle=title;message("flashcard-status","Deck updated.");resetFlashcardDeckEditor();
    await loadFlashcardDecks();renderFlashcardBuilder();return;
  }
  const submit=$("flashcard-deck-submit");submit.disabled=true;
  let result;
  try{
    result=await db.rpc("create_flashcard_deck",{
      p_title:title,p_subject:subject,p_description:description
    });
  }catch(error){message("flashcard-status","Could not create deck: "+error.message,true);return}
  finally{submit.disabled=false}
  const {data,error}=result;
  if(error){message("flashcard-status",error.message,true);return}
  if(!data||typeof data.deck_id!=="string"||!data.deck_id){message("flashcard-status","The server did not confirm deck creation.",true);return}
  activeFlashcardDeckId=data.deck_id;activeFlashcardDeckTitle=title;flashcardCards=[];resetFlashcardCardEditor();
  syncGemBalance(data.gems,Math.max(0,currentProfileGems-FLASHCARD_DECK_GEM_COST));
  resetFlashcardDeckEditor();message("flashcard-status","Deck created for 5 Gems. Adding cards is free.");
  await loadFlashcardDecks();renderFlashcardBuilder();
});
async function openFlashcardDeck(deckId){
  if(!currentUser||currentProfileRole==="guest")return;
  const deck=flashcardDecks.find(item=>String(item.id)===String(deckId));
  if(!deck){message("flashcard-status","That deck is no longer available. Refresh your deck list and try again.",true);return}
  if($("flashcard-deck-id").value)resetFlashcardDeckEditor();
  resetFlashcardCardEditor();
  activeFlashcardDeckId=deck.id;activeFlashcardDeckTitle=deck.title;flashcardIndex=0;
  if(!await loadFlashcardCards(deckId))return;
  setFlashcardView("my");
  const studio=$("flashcard-study-studio");studio.classList.remove("hidden");
  renderFlashcardStudio();
}
function renderFlashcardStudio(){
  const studio=$("flashcard-study-studio");
  if(!flashcardCards.length){
    studio.innerHTML=`<div class="flashcard-studio-heading"><h3>${esc(activeFlashcardDeckTitle)}</h3><button class="button button-outline" type="button" data-add-cards${isOfflineMode()?" disabled":""}>Add cards · Free</button></div><p class="muted">This deck has no cards yet. Add questions from Create flashcards.</p>`;
    return;
  }
  flashcardIndex=((flashcardIndex%flashcardCards.length)+flashcardCards.length)%flashcardCards.length;
  const card=flashcardCards[flashcardIndex];
  studio.innerHTML=`<div class="flashcard-studio-heading"><h3>${esc(activeFlashcardDeckTitle)}</h3><button class="button button-outline" type="button" data-add-cards${isOfflineMode()?" disabled":""}>Add cards · Free</button></div>
    <div class="flashcard-navigation"><button class="button button-outline" type="button" data-card-prev ${flashcardCards.length<2?"disabled":""}>Previous</button><span class="flashcard-progress">Card ${flashcardIndex+1} of ${flashcardCards.length}</span><button class="button button-outline" type="button" data-card-next ${flashcardCards.length<2?"disabled":""}>Next</button></div>
    <button id="flashcard-flip" class="flashcard-3d" type="button" aria-label="Flip flashcard to view the answer" aria-pressed="false">
      <span class="flashcard-face flashcard-front-face">${esc(card.front)}${card.hint?`<small>Hint: ${esc(card.hint)}</small>`:""}</span>
      <span class="flashcard-face flashcard-back-face">${card.image_url?`<img src="${esc(card.image_url)}" alt="">`:""}${esc(card.back)}</span>
    </button>
    <div class="flashcard-grading"><button class="button button-light" type="button" data-grade="again"${isOfflineMode()?" disabled":""}>Again</button><button class="button button-outline" type="button" data-grade="hard"${isOfflineMode()?" disabled":""}>Hard</button><button class="button button-primary" type="button" data-grade="good"${isOfflineMode()?" disabled":""}>Good</button><button class="button button-light" type="button" data-grade="easy"${isOfflineMode()?" disabled":""}>Easy</button></div>`;
}
$("study-schedule-grid").addEventListener("click",async event=>{
  const edit=event.target.closest("[data-schedule-edit]");
  if(edit){
    if(isOfflineMode()){message("study-schedule-status","Editing your study timetable needs an internet connection.",true);return}
    const row=studySchedules.find(item=>String(item.id)===edit.dataset.scheduleEdit);if(!row)return;
    $("study-schedule-id").value=row.id;$("schedule-subject").value=row.subject;$("schedule-day").value=String(row.day_of_week);
    $("schedule-start").value=String(row.start_time).slice(0,5);$("schedule-end").value=String(row.end_time).slice(0,5);
    $("schedule-color").value=/^#[0-9a-f]{6}$/i.test(row.color||"")?row.color:"#087f8c";
    $("schedule-notifications").checked=row.notification_enabled;$("study-schedule-submit").textContent="Save changes";
    $("study-schedule-cancel").classList.remove("hidden");setScheduleView("create");return;
  }
  const del=event.target.closest("[data-schedule-delete]");
  if(del){
    if(isOfflineMode()){message("study-schedule-status","Editing your study timetable needs an internet connection.",true);return}
    const row=studySchedules.find(item=>String(item.id)===del.dataset.scheduleDelete);
    if(!row||!confirm(`Delete the ${plannerDayNames[Number(row.day_of_week)]} study block for ${row.subject}?`))return;
    const {error}=await db.from("study_schedules").delete().eq("id",del.dataset.scheduleDelete);
    if(error){message("study-schedule-status",error.message,true);return}
    message("study-schedule-status","Study block deleted.");await loadStudySchedules();return;
  }
});
$("study-schedule-grid").addEventListener("change",async event=>{
  const toggle=event.target.closest("[data-schedule-complete]");
  if(!toggle)return;
  if(isOfflineMode()){toggle.checked=!toggle.checked;message("study-schedule-status","Updating your timetable needs an internet connection.",true);return}
  const {error}=await db.from("study_schedules").update({completed:toggle.checked}).eq("id",toggle.dataset.scheduleComplete);
  if(error){toggle.checked=!toggle.checked;message("study-schedule-status",error.message,true);return}
  const row=studySchedules.find(item=>String(item.id)===toggle.dataset.scheduleComplete);
  if(row)row.completed=toggle.checked;
  toggle.closest("tr")?.classList.toggle("is-complete",toggle.checked);
});
$("flashcard-deck-list").addEventListener("click",async event=>{
  const study=event.target.closest("[data-study-deck]");
  if(study){await openFlashcardDeck(study.dataset.studyDeck);return}
  const edit=event.target.closest("[data-edit-deck]");
  if(edit){
    const deck=flashcardDecks.find(item=>String(item.id)===edit.dataset.editDeck);if(!deck)return;
    resetFlashcardCardEditor();
    $("flashcard-deck-id").value=deck.id;$("flashcard-deck-title").value=deck.title;
    $("flashcard-deck-subject").value=deck.subject||"Other";$("flashcard-deck-description").value=deck.description||"";
    $("flashcard-deck-submit").textContent="Save deck";$("flashcard-deck-cancel").classList.remove("hidden");
    activeFlashcardDeckId=deck.id;activeFlashcardDeckTitle=deck.title;
    if(await loadFlashcardCards(deck.id)){renderFlashcardBuilder();setFlashcardView("create")}
    return;
  }
  const del=event.target.closest("[data-delete-deck]");
  if(del){
    const deck=flashcardDecks.find(item=>String(item.id)===del.dataset.deleteDeck);
    if(!deck||!confirm(`Delete the "${deck.title}" deck and all its cards?`))return;
    const {error}=await db.from("flashcard_decks").delete().eq("id",deck.id);
    if(error){message("flashcard-status",error.message,true);return}
    if(String(activeFlashcardDeckId)===String(deck.id)){
      resetFlashcardCardEditor();
      activeFlashcardDeckId=null;activeFlashcardDeckTitle="";flashcardCards=[];
      $("flashcard-create-panel").classList.add("hidden");$("flashcard-create-panel").hidden=true;
      $("flashcard-study-studio").classList.add("hidden");
    }
    if($("flashcard-deck-id").value===String(deck.id))resetFlashcardDeckEditor();
    message("flashcard-status","Deck deleted.");await loadFlashcardDecks();
  }
});
$("flashcard-edit-cancel").addEventListener("click",resetFlashcardCardEditor);
$("flashcard-add-form").addEventListener("submit",async event=>{
  event.preventDefault();
  if(!currentUser||currentProfileRole==="guest"||!activeFlashcardDeckId)return;
  if(isOfflineMode()){message("flashcard-status","Adding or editing cards needs an internet connection.",true);return}
  const row={deck_id:activeFlashcardDeckId,front:$("flashcard-front").value.trim(),back:$("flashcard-back").value.trim(),
    hint:$("flashcard-hint").value.trim()||null,image_url:$("flashcard-image").value.trim()||null};
  const submit=$("flashcard-add-submit"),editingId=editingFlashcardId;submit.disabled=true;
  try{
    if(editingId){
      const {data,error}=await db.from("flashcards").update(row).eq("id",editingId).eq("deck_id",activeFlashcardDeckId).select("id").maybeSingle();
      if(error)throw error;
      if(!data)throw new Error("This flashcard is no longer available in the selected deck.");
    }else{
      const {error}=await db.from("flashcards").insert(row);
      if(error)throw error;
    }
    resetFlashcardCardEditor();
    if(!await loadFlashcardCards(activeFlashcardDeckId))return;
    renderFlashcardBuilder();
    if(!$("flashcard-study-studio").classList.contains("hidden"))renderFlashcardStudio();
    message("flashcard-status",editingId?"Flashcard updated.":"Card added for free.");
  }catch(error){
    console.error(editingId?"Could not update flashcard.":"Could not add flashcard.",error);
    message("flashcard-status",`${editingId?"Could not update this flashcard":"Could not add the flashcard"}: ${error.message}`,true);
  }finally{submit.disabled=false}
});
$("flashcard-created-card-list").addEventListener("click",async event=>{
  const editButton=event.target.closest("[data-edit-card]");
  if(editButton){
    const card=flashcardCards.find(item=>String(item.id)===editButton.dataset.editCard);
    if(!card)return;
    editingFlashcardId=card.id;
    $("flashcard-front").value=card.front||"";$("flashcard-back").value=card.back||"";
    $("flashcard-hint").value=card.hint||"";$("flashcard-image").value=card.image_url||"";
    $("flashcard-add-submit").textContent="Save changes";
    $("flashcard-edit-cancel").classList.remove("hidden");
    $("flashcard-front").focus();return;
  }
  const button=event.target.closest("[data-delete-card]");
  if(!button||!activeFlashcardDeckId)return;
  const card=flashcardCards.find(item=>String(item.id)===button.dataset.deleteCard);
  if(!card||!confirm("Delete this flashcard? This cannot be undone."))return;
  button.disabled=true;button.textContent="Deleting…";
  try{
    const {error}=await db.from("flashcards").delete().eq("id",card.id);
    if(error)throw error;
    if(editingFlashcardId!==null&&String(editingFlashcardId)===String(card.id))resetFlashcardCardEditor();
    if(!await loadFlashcardCards(activeFlashcardDeckId)){button.disabled=false;button.textContent="Delete";return}
    flashcardIndex=Math.min(flashcardIndex,Math.max(0,flashcardCards.length-1));
    renderFlashcardBuilder();
    if(!$("flashcard-study-studio").classList.contains("hidden"))renderFlashcardStudio();
    message("flashcard-status","Flashcard deleted.");
  }catch(error){
    console.error("Could not delete flashcard.",error);
    message("flashcard-status",`Could not delete this flashcard: ${error.message}`,true);
    button.disabled=false;button.textContent="Delete";
  }
});
$("flashcard-study-studio").addEventListener("click",async event=>{
  const flip=event.target.closest("#flashcard-flip");
  if(flip){flip.classList.toggle("is-flipped");flip.setAttribute("aria-pressed",String(flip.classList.contains("is-flipped")));return}
  const add=event.target.closest("[data-add-cards]");
  if(add){
    resetFlashcardDeckEditor();resetFlashcardCardEditor();renderFlashcardBuilder();setFlashcardView("create");
    $("flashcard-front").focus();return;
  }
  if(!flashcardCards.length)return;
  if(event.target.closest("[data-card-prev]")){flashcardIndex=(flashcardIndex-1+flashcardCards.length)%flashcardCards.length;renderFlashcardStudio();return}
  if(event.target.closest("[data-card-next]")){flashcardIndex=(flashcardIndex+1)%flashcardCards.length;renderFlashcardStudio();return}
  const grade=event.target.closest("[data-grade]");
  if(!grade)return;
  const card=flashcardCards[flashcardIndex];
  const review={again:{interval:1,ease:130},hard:{interval:2,ease:200},good:{interval:4,ease:250},easy:{interval:7,ease:300}}[grade.dataset.grade];
  if(!review)return;
  const buttons=$("flashcard-study-studio").querySelectorAll("[data-grade]");
  buttons.forEach(button=>button.disabled=true);
  const nextReviewAt=new Date(Date.now()+review.interval*DAY_MILLISECONDS).toISOString();
  try{
    const {error}=await db.from("flashcards").update({
      ease:review.ease,interval_days:review.interval,next_review_at:nextReviewAt
    }).eq("id",card.id);
    if(error)throw error;
    card.ease=review.ease;card.interval_days=review.interval;card.next_review_at=nextReviewAt;
    await recordStudyActivity("flashcard_review","flashcard-status",card.id);
    flashcardIndex=(flashcardIndex+1)%flashcardCards.length;renderFlashcardStudio();
  }catch(error){
    console.error("Could not save the flashcard review.",error);
    message("flashcard-status",`Could not save this review: ${error.message}`,true);
    buttons.forEach(button=>button.disabled=false);
  }
});
document.querySelectorAll("[data-flashcard-view]").forEach(button=>button.addEventListener("click",()=>{
  setFlashcardView(button.dataset.flashcardView);
  if(button.dataset.flashcardView==="my")void loadFlashcardDecks();
}));
document.querySelectorAll("[data-planner-tab]").forEach(button=>button.addEventListener("click",()=>{
  const selectedTab=button.dataset.plannerTab;
  document.querySelectorAll("[data-planner-tab]").forEach(tab=>{
    const selected=tab===button;tab.classList.toggle("active",selected);tab.setAttribute("aria-selected",String(selected));
  });
  const panels={schedule:$("planner-schedule"),flashcards:$("planner-flashcards"),anatomy:$("planner-anatomy")};
  Object.entries(panels).forEach(([name,panel])=>{
    const selected=name===selectedTab;panel.classList.toggle("hidden",!selected);panel.hidden=!selected;
  });
  animateTabPanel(panels[selectedTab]);
  if(selectedTab!=="anatomy")window.anatomyExplorerDeactivate?.();
  if(selectedTab==="schedule")void loadStudySchedules();
  else if(selectedTab==="flashcards")void loadFlashcardDecks();
  else if(selectedTab==="anatomy")activateAnatomyExplorer();
}));
async function init(){
  populateTimeZones();
  if(!navigator.onLine)showNetworkNotice();
  if("serviceWorker" in navigator){
    navigator.serviceWorker.register("./service-worker.js",{
      scope:"./",
      updateViaCache:"none"
    }).then(registration=>{
      navigator.serviceWorker.addEventListener("message",event=>{
        if(event.data?.type==="MEDSTUDY_NAVIGATE_TO_PAGE"&&event.data.page==="classes"){
          if(currentUser)showPage("classes");
          return;
        }
        if(event.data?.type==="MEDSTUDY_OPEN_NOTIFICATIONS"){
          if(currentUser&&currentProfileRole!=="guest"){
            if($("notification-panel").classList.contains("hidden"))void toggleNotificationPanel();
            else void loadNotifications();
          }
          return;
        }
        if(event.data?.type==="MEDSTUDY_PUSH_SUBSCRIPTION_CHANGED"){
          const classEnabled=phoneClassAlertsEnabled();
          void subscribeToWebPush({
            announcementEnabled:announcementPushAlertsEnabled(),
            classEnabled,
            ...(classEnabled?{classTimeZone:Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC"}:{})
          });
        }
      });
      void registration.update();
    }).catch(error=>console.warn("Could not register the app service worker.",error));
  }
  if(!configured){message("auth-message","Setup needed: connect Supabase using the README instructions.");return}
  if(!db){message("auth-message","The Supabase client could not load. Connect to the internet and refresh to access your study data.",true);return}
  db.auth.onAuthStateChange((event,session)=>{
    if(event==="PASSWORD_RECOVERY"){
      $("auth-view").classList.remove("hidden");$("app-view").classList.add("hidden");
      $("auth-form").classList.add("hidden");$("forgot-password").classList.add("hidden");
      $("password-update-form").classList.remove("hidden");
    }else if(event==="INITIAL_SESSION"){
      if(session&&!currentUser)void signedIn(session.user);
      else if(!session&&currentUser)signedOut();
    }else if(event==="SIGNED_IN"&&session&&currentUser?.id!==session.user.id){
      window.MetrosGuideTour?.close();
      resetSessionStartedAt(session.user.id);
      $("password-update-form").classList.add("hidden");$("auth-form").classList.remove("hidden");$("forgot-password").classList.remove("hidden");
      void signedIn(session.user);
    }else if(event==="USER_UPDATED"&&session&&currentUser?.id===session.user.id&&
      currentUser.user_metadata?.requires_password_setup&&!session.user.user_metadata?.requires_password_setup){
      $("password-update-form").classList.add("hidden");$("auth-form").classList.remove("hidden");$("forgot-password").classList.remove("hidden");
      void signedIn(session.user);
    }else if(event==="SIGNED_OUT")signedOut();
  });
  try{
    const {data:{session},error}=await db.auth.getSession();
    if(error)throw error;
    if(session)await signedIn(session.user);else signedOut();
  }catch(error){
    console.error("Could not restore the login session.",error);
    signedOut();message("auth-message","Could not connect. Your session may have expired; check your network connection and try again.",true);
    showNetworkNotice();
  }
  setupLeaderboardRealtime();
}
function refreshVisibleLeaderboards(){
  if(!currentUser||currentProfileRole==="guest")return;
  if(document.hidden)return;
  leaderboardHtmlCache.clear();leaderboardRenderGeneration++;
  publicProfileVisuals.clear();
  if(leaderboardRefreshTimer)clearTimeout(leaderboardRefreshTimer);
  leaderboardRefreshTimer=setTimeout(()=>{
    leaderboardRefreshTimer=null;
    if(!$("page-progress").classList.contains("hidden")&&featureEnabled("leaderboards"))void renderLeaderboard();
    if(!$("page-home").classList.contains("hidden")&&featureEnabled("leaderboards"))void renderHomeLeaderboard();
  },1200);
}
function setupLeaderboardRealtime(){
  if(!db)return;
  const startFallback=()=>{
    if(leaderboardFallbackTimer)return;
    console.warn("Leaderboard Realtime is unavailable; using a 30-second refresh fallback.");
    leaderboardFallbackTimer=setInterval(refreshVisibleLeaderboards,30000);
  };
  db.channel("metros-leaderboard-updates")
    .on("postgres_changes",{event:"UPDATE",schema:"public",table:"leaderboard_revision"},refreshVisibleLeaderboards)
    .subscribe(status=>{
      if(status==="SUBSCRIBED"){
        if(leaderboardFallbackTimer){clearInterval(leaderboardFallbackTimer);leaderboardFallbackTimer=null}
      }else if(["CHANNEL_ERROR","TIMED_OUT","CLOSED"].includes(status)){
        startFallback();
      }
    });
}
initializeAdminTabs();
init();