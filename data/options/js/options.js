'use strict';
//console.log('debug');
var background = browser.extension.getBackgroundPage(); 
var host_list = {};

function is_meta_key(k)
{
  return k === 'list_type' || k === 'auto_reload' ||
    k === 'fine_blocked_urls' || k === 'fine_allowed_urls' ||
    k === 'show_inspect_icon' || k === 'fine_blocks' || k === 'fine_allows';
}

function get_hosts()
{
  return background.main.get_whitelist().then(set_host_list);
}

function set_host_list(o)
{
  host_list = o;
  set_list(o);
  var ar = document.getElementById('auto_reload');
  if (ar)
  {
    ar.checked = (o.auto_reload !== false);
  }
  var count = Object.keys(o).filter(function(k){ return !is_meta_key(k); }).length;
  var qty = document.getElementById('domain_qty');
  while (qty.firstChild)
  {
    qty.removeChild(qty.firstChild);
  }
  qty.appendChild(document.createTextNode(count + ' '));
  render_fine_blocks();
  render_fine_allows();
}

function set_list(o)
{
  o = sort_list(o);
  if(o)
  {
    var html ='';	
    var e = document.getElementById('tbody');
    for (var i in o)
    {
      if(is_meta_key(i))
      {
	    continue;
      }    
      var tr    = document.createElement("tr");
      var td   = document.createElement("TD");
      var text = document.createTextNode(i);
      td.appendChild(text);
      tr.appendChild(td);
      var td    = document.createElement("TD");
      var button = document.createElement("BUTTON");
      if(o[i]['wild'])
      {
        var text = document.createTextNode("yes");	      
      }
      else
      {
        var text = document.createTextNode("no");	      	    
      }
      button.appendChild(text);		
      td.appendChild(button);
      tr.appendChild(td);	
      button.addEventListener('click', toggle_wildcard);

      var td    = document.createElement("TD");
      var button = document.createElement("BUTTON");
      var text = document.createTextNode("Remove");
      button.appendChild(text);	
      td.appendChild(button);
      tr.appendChild(td);
      button.addEventListener('click', delete_host);	
        e.appendChild(tr);
    }
    if('list_type' in o)
    {	  
      document.getElementById('list_type').value=o['list_type'];
    }
    else
    {
      document.getElementById('list_type').value='whitelist';
      browser.storage.local.set({'list_type':'whitelist'});           	  
    }	  
  }
  else
  {
    document.getElementById('list_type').value='whitelist';
    browser.storage.local.set({'list_type':'whitelist'});           
  }
}



function delete_hosts()
{
  browser.storage.local.clear().then(get_hosts);
}


function add_host(e)
{
  var hostname = document.getElementById("host").value.trim().toLowerCase().replace(/^www\./, '');
  var wildcard = document.getElementById("wild").value;
  var wild = (wildcard == 'yes') ? 1 : 0;
  if(check_valid_host(hostname))
  {
    var item ={};
    item[hostname] = {'wild':wild};
    browser.storage.local.set(item).then(get_hosts);
  }
}

function delete_host(e)
{
  var tr       = e.target.parentElement.parentElement;
  var table    = e.target.parentElement.parentElement.parentElement;    
  var hostname = tr.firstElementChild.innerText;
  browser.storage.local.remove(hostname);    
  table.removeChild(tr);
  background.main.get_whitelist(); 
}

function toggle_wildcard(e)
{
  var hostname = e.target.parentElement.parentElement.firstElementChild.innerText;
  var wildcard = e.target.innerText;
  e.target.innerText = (wildcard == 'yes') ? 'no' : 'yes';    
  var wild = (wildcard == 'yes') ? 0 : 1;    
  var item ={};
  item[hostname] = {'wild':wild};
  browser.storage.local.set(item); 
  background.main.get_whitelist();        
}


function get_date()
{
  var d = new Date();
  var str = pad_str(d.getFullYear()) +
  pad_str(1 + d.getMonth()) +
  pad_str(d.getDate()) +
  pad_str(d.getHours()) +
  pad_str(d.getMinutes()) +
  pad_str(d.getSeconds());
  return(str);
}

function pad_str(i)
{
  return (i < 10) ? "0" + i : "" + i;
}

function check_valid_host(string)
{
  if (/^((2[0-4]|1[0-9]|[1-9])?[0-9]|25[0-5])(\.((2[0-4]|1[0-9]|[1-9])?[0-9]|25[0-5])){3}$/.test(string))
  {
    var octets = string.split('.');
    if ((octets[0] == 0) || (octets[0] == 10) || (octets[0] == 127) || (octets[3] == 255)
	|| (octets[3] == 0)
	|| ((octets[0] == 169) && (octets[1] == 254))
	|| ((octets[0] == 172) && (octets[1] & 0xf0 == 16))
	|| ((octets[0] == 192) && (octets[1] == 0) && (octets[2] == 2))
	|| ((octets[0] == 192) && (octets[1] == 88) && (octets[3] == 99))
	|| ((octets[0] == 192) && (octets[1] == 168))
	|| ((octets[0] == 198) && (octets[1] & 0xfe == 18))
	|| (octets[0] & 0xf0 == 224)
	|| (octets[0] & 0xf0 == 240))
  	return false;
  }
  else if(!/^([a-z0-9][a-z0-9-]*[a-z0-9]\.)+[a-z]{2,}$/.test(string))
  {
    return false;
  }	
  return true;
}	

/******************************************
Import Export Functions
*******************************************/
function import_hosts(e)
{
  var file = e.target.files[0];
  if (!file)
  {
    return;
  }
  var reader = new FileReader();
  reader.onload = function()
  {
    var clean = {};
    try
    {
      var o = JSON.parse(reader.result);
      Object.keys(o).forEach(function(k)
      {
        if (k === 'list_type')
        {
          if (o[k] === 'whitelist' || o[k] === 'blacklist')
          {
            clean[k] = o[k];
          }
        }
        else if (k === 'auto_reload')
        {
          clean[k] = o[k] !== false;
        }
        else if ((k === 'fine_blocks' || k === 'fine_allows') && o[k] && typeof o[k] === 'object' && !Array.isArray(o[k]))
        {
          var m = {};
          Object.keys(o[k]).forEach(function(h){
            if (Array.isArray(o[k][h]))
            {
              var arr = o[k][h].filter(function(u){ return typeof u === 'string' && u.length > 0; });
              if (arr.length) m[h] = arr;
            }
          });
          clean[k] = m;
        }
        else if (k === 'fine_blocked_urls' && Array.isArray(o[k]))
        {
          clean[k] = o[k].filter(function(u){ return typeof u === 'string' && u.length > 0; });
        }
        else if (k === 'fine_allowed_urls' && Array.isArray(o[k]))
        {
          clean[k] = o[k].filter(function(u){ return typeof u === 'string' && u.length > 0; });
        }
        else if (check_valid_host(k))
        {
          clean[k] = {'wild': o[k] && o[k].wild == 1 ? 1 : 0};
        }
      });
    }
    catch (err)
    {
      window.alert('Invalid import file');
      return;
    }
    browser.storage.local.set(clean).then(get_hosts);
  };
  reader.readAsText(file);
}

function export_hosts()
{
  browser.storage.local.get().then(function(items)
  {
    var result = JSON.stringify(items, null, 2);
    var blob = new Blob([result], {type: 'application/json'});
    var d = get_date();
    return browser.downloads.download(
    {
      url: URL.createObjectURL(blob),
      filename: 'javascript_whitelist_'+d+'.json'
    });
  });
}

/******************************************
Sorting
*******************************************/
function sort_list(o)
{
  let so = {};
  Object.keys(o).sort().forEach(function(k, i)
  {
    so[k]=  o[k];
  });
  return so;
}

/******************************************
Search
*******************************************/
function search(e)
{
  var tbody = document.getElementById('tbody');
  while (tbody.firstChild)
  {
    tbody.removeChild(tbody.firstChild);
  }
  let o = {};
  if ('list_type' in host_list)
  {
    o.list_type = host_list.list_type;
  }
  if ('auto_reload' in host_list)
  {
    o.auto_reload = host_list.auto_reload;
  }
  Object.keys(host_list).sort().forEach(function(k, i)
  {
    if(k.toLowerCase().indexOf(e.target.value.toLowerCase()) > -1)
    {
      o[k]=  host_list[k];
    }
  });

  var count = Object.keys(o).filter(function(k){ return !is_meta_key(k); }).length;
  let qty = document.getElementById('domain_qty');
  while (qty.firstChild)
  {
    qty.removeChild(qty.firstChild);
  }
  qty.appendChild(document.createTextNode(count + ' '));
  set_list(o);
}

/******************************************
Fine blocks
*******************************************/
function render_fine_map(tbodyId, map, removeFn, rerender)
{
  var tbody = document.getElementById(tbodyId);
  if (!tbody) return;
  while (tbody.firstChild) tbody.removeChild(tbody.firstChild);
  Object.keys(map || {}).sort().forEach(function(host){
    (map[host] || []).forEach(function(url){
      var tr = document.createElement('tr');
      var tdH = document.createElement('td');
      tdH.textContent = host === '*' ? 'global' : host;
      var tdU = document.createElement('td');
      tdU.textContent = url;
      tdU.title = url;
      var tdA = document.createElement('td');
      var btn = document.createElement('button');
      btn.textContent = 'Remove';
      btn.addEventListener('click', function(){
        removeFn(url, host, host === '*');
        setTimeout(function(){
          browser.storage.local.get().then(function(db){
            background.main.set_whitelist(db);
            rerender();
          });
        }, 200);
      });
      tdA.appendChild(btn);
      tr.appendChild(tdH);
      tr.appendChild(tdU);
      tr.appendChild(tdA);
      tbody.appendChild(tr);
    });
  });
}

function render_fine_blocks()
{
  render_fine_map('fine_tbody', background.main && background.main.fine_blocks, background.removeFineBlock, render_fine_blocks);
}

function render_fine_allows()
{
  render_fine_map('fine_allow_tbody', background.main && background.main.fine_allows, background.removeFineAllow, render_fine_allows);
}
function event_list_type(e)
{
  var list_type =  e.target.options[e.target.selectedIndex].value;
  browser.storage.local.set({'list_type':list_type}).then(function()
  {
    background.main.get_whitelist();
  });
}

document.addEventListener('DOMContentLoaded', get_hosts);
document.getElementById('add_host').addEventListener('click',add_host);
document.getElementById('delete_hosts').addEventListener('click',delete_hosts);
document.getElementById('export_hosts').addEventListener('click',export_hosts);
document.getElementById('import_hosts').addEventListener('change',import_hosts);
document.getElementById('list_type').addEventListener('change',event_list_type);
document.getElementById('auto_reload').addEventListener('change', function(e){
  browser.storage.local.set({'auto_reload': e.target.checked}).then(function(){
    background.main.get_whitelist();
  });
});
document.getElementById("search").addEventListener("keyup", search);

//document.getElementById('fill').addEventListener('click',fill_random_hosts);

function fill_random_hosts()
{
  var db = {};
  for(var x=0;x<100;x++)
  {
    var txt = make_text(make_no(3,20));
    db[txt+'.com'] = {'wild':make_no(0,1)};
  }	
  browser.storage.local.set(db);
}


/* helping to generate a random range */
function make_no(min, max)
{
  min = Math.ceil(min);
  max = Math.floor(max);
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function make_text(length)
{
  var text = "";
  var possible = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  for (var i = 0; i < length; i++)
    text += possible.charAt(Math.floor(Math.random() * possible.length));
  return text;
}
