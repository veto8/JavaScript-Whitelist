'use strict';
var bg = chrome.extension.getBackgroundPage();

function host_of(url)
{
  try
  {
    var u = new URL(url);
    if (u.protocol !== 'http:' && u.protocol !== 'https:')
    {
      return '';
    }
    return u.hostname;
  }
  catch (err)
  {
    return '';
  }
}

function set_host_list()
{
  document.getElementById('list_type').textContent = (bg.main && bg.main.list_type) ? bg.main.list_type : 'whitelist';
  chrome.tabs.query({active: true, currentWindow: true}, function(tabsArr){
    if (!tabsArr || tabsArr.length === 0) return;
    var tid = tabsArr[0].id;
    var pageUrl = tabsArr[0].url || '';
    document.getElementById('page_url').textContent = pageUrl;
    document.getElementById('page_url').title = pageUrl;
    var tabData = bg.tabs && bg.tabs[tid];
    var scripts = (tabData && tabData.scripts) ? tabData.scripts.slice() : [];
    var allowed = (tabData && typeof tabData.whitelist === 'boolean') ? tabData.whitelist : bg.main.is_allowed(host_of(tabsArr[0].url));
    var tbody = document.getElementById('list');
    var emptyEl = document.getElementById('empty');
    var actionHead = document.getElementById('action_head');
    var tuneHint = document.getElementById('tune_hint');
    tbody.innerHTML = '';

    if (allowed)
    {
      actionHead.textContent = 'Block';
      tuneHint.textContent = 'Site is allowed. Uncheck a source to block that individual script or frame.';
    }
    else
    {
      actionHead.textContent = 'Allow';
      tuneHint.textContent = 'Site is blocked. Check a source to allow that individual script or frame; inline scripts stay blocked.';
    }

    if (scripts.length === 0)
    {
      emptyEl.style.display = 'block';
      return;
    }
    emptyEl.style.display = 'none';

    var fineBlocked = (bg.main && bg.main.fine_blocked_urls) ? bg.main.fine_blocked_urls : [];
    var blockedSet = {};
    fineBlocked.forEach(function(u){ blockedSet[u] = true; });
    var fineAllowed = (bg.main && bg.main.fine_allowed_urls) ? bg.main.fine_allowed_urls : [];
    var allowedSet = {};
    fineAllowed.forEach(function(u){ allowedSet[u] = true; });

    scripts.forEach(function(srcUrl){
      var tr = document.createElement('tr');
      var tdCheck = document.createElement('td');
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = allowed ? !blockedSet[srcUrl] : !!allowedSet[srcUrl];
      cb.addEventListener('change', function(){
        if (allowed)
        {
          if (cb.checked)
          {
            bg.removeFineBlock(srcUrl);
          }
          else
          {
            bg.addFineBlock(srcUrl);
          }
        }
        else
        {
          if (cb.checked)
          {
            bg.addFineAllow(srcUrl);
          }
          else
          {
            bg.removeFineAllow(srcUrl);
          }
        }
      });
      tdCheck.appendChild(cb);
      var tdUrl = document.createElement('td');
      tdUrl.textContent = srcUrl;
      tdUrl.title = srcUrl;
      var tdCopy = document.createElement('td');
      var copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.textContent = 'Copy';
      copyBtn.addEventListener('click', function(){
        copy_text(srcUrl, copyBtn);
      });
      tdCopy.appendChild(copyBtn);
      tr.appendChild(tdCheck);
      tr.appendChild(tdUrl);
      tr.appendChild(tdCopy);
      tbody.appendChild(tr);
    });
  });
}
document.addEventListener('DOMContentLoaded', set_host_list);
document.addEventListener('DOMContentLoaded', function(){
  document.getElementById('copy_page').addEventListener('click', function(){
    copy_text(document.getElementById('page_url').textContent, this);
  });
  document.getElementById('refresh_page').addEventListener('click', function(){
    chrome.tabs.query({active: true, currentWindow: true}, function(tabsArr){
      if (tabsArr && tabsArr[0])
      {
        chrome.tabs.reload(tabsArr[0].id);
      }
    });
  });
});

function copy_text(text, button)
{
  var done = function(){
    button.textContent = 'Copied';
  };
  if (navigator.clipboard && navigator.clipboard.writeText)
  {
    navigator.clipboard.writeText(text).then(done, function(){
      copy_fallback(text, done);
    });
  }
  else
  {
    copy_fallback(text, done);
  }
}

function copy_fallback(text, done)
{
  var area = document.createElement('textarea');
  area.value = text;
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  try { document.execCommand('copy'); } catch (err) {}
  document.body.removeChild(area);
  done();
}