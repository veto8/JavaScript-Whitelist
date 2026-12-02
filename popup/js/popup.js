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
      actionHead.textContent = 'Allow';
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

    var pageHost = host_of(pageUrl);
    var fineBlocks = (bg.main && bg.main.fine_blocks) ? bg.main.fine_blocks : {};
    var fineAllows = (bg.main && bg.main.fine_allows) ? bg.main.fine_allows : {};
    function has(map, host, u) { return !!(map[host] && map[host].indexOf(u) >= 0); }

    scripts.forEach(function(srcUrl){
      var tr = document.createElement('tr');
      var tdCheck = document.createElement('td');
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      var tdGlobal = document.createElement('td');
      var gcb = document.createElement('input');
      gcb.type = 'checkbox';
      gcb.title = 'Apply globally';

      var blockedHere = has(fineBlocks, pageHost, srcUrl);
      var blockedGlobal = has(fineBlocks, '*', srcUrl);
      var allowedHere = has(fineAllows, pageHost, srcUrl);
      var allowedGlobal = has(fineAllows, '*', srcUrl);

      if (allowed)
      {
        gcb.checked = blockedGlobal;
        cb.checked = !(blockedGlobal || blockedHere);
      }
      else
      {
        gcb.checked = allowedGlobal;
        cb.checked = allowedGlobal || allowedHere;
      }

      function applyFine()
      {
        var global = gcb.checked;
        if (allowed)
        {
          bg.removeFineBlock(srcUrl, pageHost, false);
          bg.removeFineBlock(srcUrl, '*', true);
          if (!cb.checked) bg.addFineBlock(srcUrl, pageHost, global);
        }
        else
        {
          bg.removeFineAllow(srcUrl, pageHost, false);
          bg.removeFineAllow(srcUrl, '*', true);
          if (cb.checked) bg.addFineAllow(srcUrl, pageHost, global);
        }
      }

      cb.addEventListener('change', function(){
        if (cb.checked === allowed)
        {
          gcb.checked = false;
        }
        applyFine();
      });
      gcb.addEventListener('change', function(){
        if (gcb.checked) cb.checked = allowed ? false : true;
        applyFine();
      });

      tdCheck.appendChild(cb);
      tdGlobal.appendChild(gcb);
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
      tr.appendChild(tdGlobal);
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