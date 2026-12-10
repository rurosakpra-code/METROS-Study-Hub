(function(){
  "use strict";

  const FIRST_VISIT_KEY="medstudy:guide-mode:v3:";
  let driverInstance=null;
  let activeUserId="";
  let steps=[];
  let transitionTimer=null;
  let isTransitioning=false;
  let onStateChange=()=>{};

  function readSession(){
    try{
      return{
        active:sessionStorage.getItem(`${activeUserId}:metros:guide-mode:active`)==="true",
        step:Number(sessionStorage.getItem(`${activeUserId}:metros:guide-mode:step`))||0
      };
    }catch(error){
      console.error("Could not read the Guide Mode session.",error);
      return{active:false,step:0};
    }
  }

  function saveSession(index){
    try{
      sessionStorage.setItem(`${activeUserId}:metros:guide-mode:active`,"true");
      sessionStorage.setItem(`${activeUserId}:metros:guide-mode:step`,String(index));
    }catch(error){
      console.error("Could not save the Guide Mode session.",error);
      window.MetrosGuideApp?.showMessage?.("Guide Mode can continue, but this browser could not save its place.");
    }
  }

  function clearSession(){
    try{
      sessionStorage.removeItem(`${activeUserId}:metros:guide-mode:active`);
      sessionStorage.removeItem(`${activeUserId}:metros:guide-mode:step`);
    }catch(error){
      console.error("Could not clear the Guide Mode session.",error);
    }
  }

  function firstVisitKey(userId){
    return`${FIRST_VISIT_KEY}${userId}`;
  }

  function markVisited(userId){
    try{
      localStorage.setItem(firstVisitKey(userId),"true");
    }catch(error){
      console.error("Could not save the Guide Mode first-visit flag.",error);
      window.MetrosGuideApp?.showMessage?.("Guide Mode started, but this browser could not save the first-visit preference.");
    }
  }

  function wasVisited(userId){
    try{
      return localStorage.getItem(firstVisitKey(userId))==="true";
    }catch(error){
      console.error("Could not read the Guide Mode first-visit flag.",error);
      window.MetrosGuideApp?.showMessage?.("Guide Mode could not check its first-visit preference.");
      return true;
    }
  }

  function buildSteps(context){
    const steps=[
      {page:"home",element:"#nav-menu-toggle",title:"Your study hub, all in one place",description:"The navigation menu connects you to the dashboard, quizzes, results, classes, study tools and more.",side:"bottom"},
      {page:"home",element:"#home-welcome-banner",title:"Welcome to your study space",description:"Your dashboard is the starting point for your study plan, courses and recent activity.",side:"bottom"},
      {page:"home",element:"#home-courses-section",title:"Start with a course",description:"Choose one of your core medical subjects to find focused practice and learning material.",side:"top",available:context.features.quizzes&&context.preferences.homeSections?.courses!==false},
      {page:"home",element:"#home-study-tasks",title:"Make your next step count",description:"Add a small, specific task and due date to keep your study sessions moving.",side:"top",available:context.role!=="guest"&&context.preferences.homeSections?.tasks!==false},
      {page:"home",element:"#home-quickstart",title:"Practise, then review",description:"Open quizzes or check your learning record directly from the dashboard.",side:"top",available:context.preferences.homeSections?.quickstart!==false}
    ];

    if(context.features.quizzes){
      steps.push(
        {page:"quizzes",element:".quiz-category-tabs",title:"Choose a quiz category",description:"Browse available practice quizzes, completed quizzes and mock examinations.",side:"bottom"},
        {page:"quizzes",element:".quiz-filter-details > summary",title:"Find a quiz faster",description:"Open the compact filters to narrow by course, topic, difficulty or favourites.",side:"bottom"},
        {page:"quizzes",element:"#quiz-list",title:"Pick your next challenge",description:"Quiz cards show the course and useful details before you begin.",side:"top"}
      );
    }

    if(context.features.leaderboards||context.features.practiceScores||context.role==="guest"){
      steps.push(
        {page:"progress",element:"#progress-tab-overview",tabGroup:"progress",tab:"overview",title:"Your study overview",description:"Review your study habits, weekly target and personalized recommendations.",side:"bottom"},
        {page:"progress",element:"#progress-tab-results",tabGroup:"progress",tab:"results",title:"Your results, your record",description:"Record a private practice score, review attempts and export a progress report.",side:"bottom"}
      );
      if(context.role!=="guest"&&context.features.leaderboards){
        steps.push({page:"progress",element:"#progress-tab-group",tabGroup:"progress",tab:"group",title:"Learn with your group",description:"Compare verified study activity. Members control whether their results appear here.",side:"bottom"});
      }
    }

    if(context.role!=="guest"&&(context.features.classes||context.features.exams)){
      if(context.features.dailyQuestion)steps.push({page:"classes",element:"#daily-question-panel",title:"A quick daily challenge",description:"When enabled, Question of the Day gives your group a short daily practice prompt.",side:"bottom"});
      if(context.features.classes){
        steps.push(
          {page:"classes",element:"#class-tab-timetable",tabGroup:"classes",tab:"timetable",title:"Your lecture timetable",description:"Keep track of lectures and class alerts in this dedicated schedule view.",side:"bottom"},
          {page:"classes",element:"#timetable-day-tabs",tabGroup:"classes",tab:"timetable",title:"Move through the week",description:"Choose a weekday to see the lectures scheduled for that day.",side:"bottom"}
        );
      }
      if(context.features.exams)steps.push({page:"classes",element:"#class-tab-exams",tabGroup:"classes",tab:"exams",title:"Upcoming exams",description:"Switch here to see exam dates and countdowns set for your class.",side:"bottom"});
    }

    if(context.role==="member"||context.role==="admin"){
      steps.push(
        {page:"study-tools",element:"#study-planner-section",title:"Build a study routine",description:"Create a personal weekly timetable and keep your revision plan in one place.",side:"top"},
        {page:"study-tools",element:'[data-schedule-view="create"]',title:"Add a study block",description:"Set a subject, day and time to build a repeatable study schedule.",side:"bottom",scheduleView:"create"},
        {page:"study-tools",element:'[data-schedule-view="view"]',title:"Track your timetable",description:"Your saved study blocks are collected in a compact weekly table.",side:"bottom",scheduleView:"view"},
        {page:"study-tools",element:'[data-planner-tab="flashcards"]',title:"Switch to flashcards",description:"Build revision decks for active recall. Creating a deck costs Gems; adding cards is free.",side:"bottom",plannerTab:"flashcards"},
        {page:"study-tools",element:'[data-flashcard-view="create"]',title:"Create a revision deck",description:"Name a deck and choose its subject, then add cards to practise.",side:"bottom",plannerTab:"flashcards",flashcardView:"create"},
        {page:"study-tools",element:'[data-flashcard-view="my"]',title:"Review your cards",description:"Open your saved decks to study or update your flashcards.",side:"bottom",plannerTab:"flashcards",flashcardView:"my"}
      );

      if(context.features.resources){
        steps.push(
          {page:"resources",element:"#resource-tabs",title:"Your study library",description:"Switch between notes, videos, textbooks and other references by category.",side:"bottom"},
          {page:"resources",element:"#resource-course-filter",title:"Focus on a course",description:"Filter library materials to find resources for the subject you're studying.",side:"bottom"},
          {page:"resources",element:"#resource-drive-panel",title:"Search shared documents",description:"Search shared Drive files by name, then preview or download the material you need.",side:"top"}
        );
      }

      steps.push(
        {page:"achievements",element:"#achievement-tab-locked",title:"See what you can achieve",description:"Explore milestones, completed rewards and daily challenges from the achievement tabs.",side:"bottom"},
        {page:"profile",element:"#profile-hero-name",title:"Your study identity",description:"Your profile brings your academic details and personal study identity together.",side:"bottom"},
        {page:"profile",element:"#profile-tab-button-progress",title:"Your profile progress",description:"See your streak, quiz activity and course practice at a glance.",side:"bottom",profileTab:"progress",available:context.features.leaderboards||context.features.practiceScores},
        {page:"profile",element:"#profile-tab-button-shop",title:"Make the hub feel like yours",description:"Browse the Gems Shop for themes, avatars and study boosters.",side:"bottom",profileTab:"shop",available:context.gemsEnabled},
        {page:"profile",element:"#shop-theme-style-filters",title:"Find a theme you love",description:"Filter the available themes by style and rarity. Your equipped theme updates the whole hub.",side:"top",profileTab:"shop",available:context.gemsEnabled},
        {page:"home",element:"#settings-toggle",title:"Tune your preferences",description:"Open Settings to adjust appearance, reminders, privacy and other study hub options.",side:"bottom"},
        {page:"home",element:"#settings-dark-mode",title:"Dark mode follows your preference",description:"Toggle dark mode here. Guide Mode colours adapt instantly to the active appearance and Theme Shop palette.",side:"bottom",action:"dark-mode"}
      );
      if(context.features.announcements||context.features.scheduleReminders){
        steps.push({page:"home",element:"#notification-toggle",title:"Keep up with announcements",description:"Your notification centre collects announcements and class reminders.",side:"bottom"});
      }
      steps.push({page:"home",element:"#gem-balance-button",title:"Your rewards and Gems",description:"Check your balance and open the Gems Shop from the study hub header.",side:"bottom"});
    }

    if(context.isAdmin){
      steps.push(
        {page:"admin",element:'[data-admin-tab="overview"]',adminTab:"overview",title:"Your admin workspace",description:"Focused tabs keep site management organized and easier to scan.",side:"bottom"},
        {page:"admin",element:"#admin-schedule-tab-classes",adminTab:"class-and-exam-timetables",tabGroup:"admin-schedule",tab:"classes",title:"Manage class timetables",description:"Create and update the weekday lecture schedule shown to students.",side:"bottom"},
        {page:"admin",element:"#admin-schedule-tab-exams",adminTab:"class-and-exam-timetables",tabGroup:"admin-schedule",tab:"exams",title:"Manage exam periods",description:"Set exam dates, course and type in their own focused tab.",side:"bottom"},
        {page:"admin",element:'[data-admin-tab="quizzes-and-study-resources"]',adminTab:"quizzes-and-study-resources",title:"Publish learning content",description:"Manage quiz links and course resources from the content workspace.",side:"bottom"},
        {page:"admin",element:'[data-admin-tab="users-and-website-activity"]',adminTab:"users-and-website-activity",title:"Support your study community",description:"Invite members and review account activity or student feedback in their dedicated tabs.",side:"bottom"}
      );
    }
    steps.push({page:"home",element:"footer",title:"Ready when you are",description:"That’s the full tour. You can restart Guide Mode from the header whenever you need a refresher.",side:"top"});

    return steps
      .filter(step=>step.available!==false)
      .filter(step=>document.querySelector(step.element));
  }

  function setActive(active){
    onStateChange(active);
  }

  function closeTour(){
    if(transitionTimer){clearTimeout(transitionTimer);transitionTimer=null}
    isTransitioning=false;
    clearSession();
    const current=driverInstance;
    driverInstance=null;
    setActive(false);
    if(current?.isActive())current.destroy();
  }

  function prepareStep(index){
    const step=steps[index];
    if(!step)return false;
    window.MetrosGuideApp?.prepare?.(step);
    const element=document.querySelector(step.element);
    return Boolean(element);
  }

  function showStep(index){
    if(index<0||index>=steps.length){
      closeTour();
      return;
    }
    if(!prepareStep(index)){
      showStep(index+1);
      return;
    }
    saveSession(index);
    window.setTimeout(()=>{
      if(!driverInstance)return;
      const element=document.querySelector(steps[index].element);
      if(!element){
        showStep(index+1);
        return;
      }
      if(driverInstance.isActive())driverInstance.moveTo(index);
      else driverInstance.drive(index);
    },steps[index].page===steps[index-1]?.page?180:420);
  }

  function moveTo(index){
    if(isTransitioning)return;
    if(index>=steps.length){
      closeTour();
      return;
    }
    if(index<0){
      closeTour();
      return;
    }
    const currentIndex=driverInstance?.getActiveIndex()??readSession().step;
    const current=steps[currentIndex];
    const next=steps[index];
    isTransitioning=true;
    const popover=driverInstance?.getState().popover;
    if(popover){
      popover.nextButton.disabled=true;
      popover.previousButton.disabled=true;
    }
    const delay=current?.page===next?.page?180:420;
    if(transitionTimer)clearTimeout(transitionTimer);
    transitionTimer=window.setTimeout(()=>{
      transitionTimer=null;
      isTransitioning=false;
      if(driverInstance?.isActive())showStep(index);
    },delay);
  }

  function start(context,{automatic=false,resume=false}={}){
    if(!context?.userId)return false;
    activeUserId=context.userId;
    if(automatic&&!resume&&wasVisited(activeUserId))return false;
    const driverFactory=window.driver?.js?.driver;
    if(typeof driverFactory!=="function"){
      console.error("Driver.js did not load; Guide Mode cannot start.");
      window.MetrosGuideApp?.showMessage?.("Guide Mode could not load. Check your connection and try again.");
      return false;
    }
    if(driverInstance?.isActive())driverInstance.destroy();
    steps=buildSteps(context);
    if(!steps.length){
      window.MetrosGuideApp?.showMessage?.("Guide Mode could not find any available sections.");
      return false;
    }
    const stored=readSession();
    const firstStep=resume&&stored.active?stored.step:0;
    markVisited(activeUserId);
    setActive(true);
    driverInstance=driverFactory({
      steps:steps.map(step=>({
        element:step.element,
        disableActiveInteraction:true,
        popover:{
          title:step.title,
          description:step.description,
          side:step.side||"bottom",
          align:"start",
          nextBtnText:steps.indexOf(step)<steps.length-1&&step.page!==steps[steps.indexOf(step)+1].page?"Next Page →":"Continue",
          prevBtnText:"Back",
          doneBtnText:steps.indexOf(step)===steps.length-1?"Finish tour":"Continue",
          showProgress:true,
          progressText:"Step {{current}} of {{total}}"
        }
      })),
      animate:true,
      duration:420,
      smoothScroll:true,
      scrollIntoView:true,
      overlayOpacity:.68,
      stagePadding:12,
      stageRadius:16,
      popoverOffset:14,
      popoverClass:"custom-guide-popover",
      allowClose:true,
      overlayClickBehavior:"close",
      allowKeyboardControl:true,
      showProgress:true,
      progressText:"Step {{current}} of {{total}}",
      nextBtnText:"Continue",
      prevBtnText:"Back",
      doneBtnText:"Finish tour",
      onNextClick:()=>moveTo((driverInstance?.getActiveIndex()??0)+1),
      onPrevClick:()=>moveTo((driverInstance?.getActiveIndex()??0)-1),
      onCloseClick:closeTour,
      onDoneClick:closeTour,
      onDestroyed:()=>{
        if(!isTransitioning)closeTour();
      }
    });
    showStep(Math.min(firstStep,steps.length-1));
    return true;
  }

  function restart(context){
    closeTour();
    return start(context);
  }

  function resume(context){
    activeUserId=context?.userId||"";
    const stored=readSession();
    if(stored.active)return start(context,{resume:true});
    return start(context,{automatic:true});
  }

  function toggle(context){
    if(driverInstance?.isActive()){
      closeTour();
      return false;
    }
    return restart(context);
  }

  function isActive(){return Boolean(driverInstance?.isActive())}

  window.MetrosGuideTour={start,restart,resume,toggle,close:closeTour,isActive,setOnStateChange(callback){onStateChange=callback}};
})();
