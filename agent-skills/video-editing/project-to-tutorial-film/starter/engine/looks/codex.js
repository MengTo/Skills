/* codex.js: the Codex window as HTML, measured from the real app at 150 %: CX.window({ chats, tabs, url }) returns its markup; a scene
   drives .cx-u (the sent prompt), .cx-a (the reply), .cx-r (work rows), .cx-tx (the composer) and .cx-view (its browser). */
(function () {
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  const I = {
    back: [
      'lucide:arrow-left',
      [5, 5, 14, 14],
      '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" d="m12 19l-7-7l7-7m7 7H5"/>',
    ],
    fwd: [
      'lucide:arrow-right',
      [5, 5, 14, 14],
      '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" d="M5 12h14m-7-7l7 7l-7 7"/>',
    ],
    sideL: [
      'lucide:panel-left',
      [3, 3, 18, 18],
      '<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/></g>',
    ],
    sideR: [
      'lucide:panel-right',
      [3, 3, 18, 18],
      '<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M15 3v18"/></g>',
    ],
    folder: [
      'solar:folder-2-linear',
      [2, 2, 20, 20],
      '<g fill="none" stroke="currentColor" stroke-linecap="round"><path d="M22 11L2 11"/><path d="M11 4L10.4497 3.44975C10.1763 3.17633 10.0396 3.03961 9.89594 2.92051C9.27652 2.40704 8.51665 2.09229 7.71557 2.01738C7.52976 2 7.33642 2 6.94975 2C6.06722 2 5.62595 2 5.25839 2.06935C3.64031 2.37464 2.37464 3.64031 2.06935 5.25839C2 5.62595 2 6.06722 2 6.94975V14C2 17.7712 2 19.6569 3.17157 20.8284C4.34315 22 6.22876 22 10 22H14C17.7712 22 19.6569 22 20.8284 20.8284C22 19.6569 22 17.7712 22 14V11.7979C22 9.16554 22 7.84935 21.2305 6.99383C21.1598 6.91514 21.0849 6.84024 21.0062 6.76946C20.1506 6 18.8345 6 16.2021 6H15.8284C14.6747 6 14.0979 6 13.5604 5.84678C13.2651 5.7626 12.9804 5.64471 12.7121 5.49543C12.2237 5.22367 11.8158 4.81578 11 4Z"/></g>',
    ],
    folderOpen: [
      'lucide:folder-open',
      [2, 3, 20.004, 17],
      '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" d="m6 14l1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/>',
    ],
    chev: [
      'lucide:chevron-down',
      [6, 9, 12, 6],
      '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" d="m6 9l6 6l6-6"/>',
    ],
    chevR: [
      'lucide:chevron-right',
      [9, 6, 6, 12],
      '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" d="m9 18l6-6l-6-6"/>',
    ],
    share: [
      'lucide:upload',
      [3, 3, 18, 18],
      '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" d="M12 3v12m5-7l-5-5l-5 5m14 7v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>',
    ],
    list: [
      'lucide:list',
      [3, 5, 18, 14],
      '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" d="M3 5h.01M3 12h.01M3 19h.01M8 5h13M8 12h13M8 19h13"/>',
    ],
    expand: [
      'lucide:maximize-2 (corners)',
      [3, 3, 18, 18],
      '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" d="M15 3h6v6M9 21H3v-6"/>',
    ],
    plus: [
      'lucide:plus',
      [5, 5, 14, 14],
      '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" d="M5 12h14m-7-7v14"/>',
    ],
    x: [
      'lucide:x',
      [6, 6, 12, 12],
      '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" d="M18 6L6 18M6 6l12 12"/>',
    ],
    bell: [
      'lucide:bell',
      [3.001, 2, 18, 20],
      '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" d="M10.268 21a2 2 0 0 0 3.464 0m-10.47-5.674A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
    ],
    search: [
      'lucide:search',
      [3, 3, 18, 18],
      '<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="m21 21l-4.34-4.34"/><circle cx="11" cy="11" r="8"/></g>',
    ],
    compose: [
      'lucide:square-pen',
      [3, 2.004, 18.996, 18.996],
      '<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z"/></g>',
    ],
    home: [
      'solar:home-2-bold',
      [2, 2, 20, 20],
      '<path fill="currentColor" fill-rule="evenodd" d="M2.5192 7.82274C2 8.77128 2 9.91549 2 12.2039V13.725C2 17.6258 2 19.5763 3.17157 20.7881C4.34315 22 6.22876 22 10 22H14C17.7712 22 19.6569 22 20.8284 20.7881C22 19.5763 22 17.6258 22 13.725V12.2039C22 9.91549 22 8.77128 21.4808 7.82274C20.9616 6.87421 20.0131 6.28551 18.116 5.10812L16.116 3.86687C14.1106 2.62229 13.1079 2 12 2C10.8921 2 9.88939 2.62229 7.88403 3.86687L5.88403 5.10813C3.98695 6.28551 3.0384 6.87421 2.5192 7.82274ZM11.25 18C11.25 18.4142 11.5858 18.75 12 18.75C12.4142 18.75 12.75 18.4142 12.75 18V15C12.75 14.5858 12.4142 14.25 12 14.25C11.5858 14.25 11.25 14.5858 11.25 15V18Z" clip-rule="evenodd"/>',
    ],
    cards: [
      'solar:notes-linear',
      [2, 2, 19.584, 19.998],
      '<g fill="none" stroke="currentColor" stroke-linecap="round"><path d="M20.8293 10.7154L20.3116 12.6473C19.7074 14.9024 19.4052 16.0299 18.7203 16.7612C18.1795 17.3386 17.4796 17.7427 16.7092 17.9223C16.6129 17.9448 16.5152 17.9621 16.415 17.9744C15.4999 18.0873 14.3834 17.7881 12.3508 17.2435L12.3508 17.2435C10.0957 16.6392 8.96815 16.3371 8.23687 15.6522C7.65945 15.1114 7.25537 14.4115 7.07573 13.641C6.84821 12.6652 7.15033 11.5377 7.75458 9.28263L8.27222 7.35077L8.27227 7.35057C8.35915 7.02633 8.43979 6.7254 8.51621 6.44561C8.97128 4.77957 9.27709 3.86298 9.86351 3.23687C10.4043 2.65945 11.1042 2.25537 11.8747 2.07573C12.8504 1.84821 13.978 2.15033 16.2331 2.75458C18.4881 3.35883 19.6157 3.66095 20.347 4.34587C20.9244 4.88668 21.3285 5.58657 21.5081 6.35703C21.7356 7.3328 21.4335 8.46034 20.8293 10.7154Z"/><path d="M16.415 17.9741C16.2065 18.6126 15.8399 19.1902 15.347 19.6519C14.6157 20.3368 13.4881 20.6389 11.2331 21.2432C8.97798 21.8474 7.85044 22.1495 6.87466 21.922C6.10421 21.7424 5.40432 21.3383 4.86351 20.7609C4.17859 20.0296 3.87647 18.9021 3.27222 16.647L2.75458 14.7151C2.15033 12.46 1.84821 11.3325 2.07573 10.3567C2.25537 9.58627 2.65945 8.88638 3.23687 8.34557C3.96815 7.66065 5.09569 7.35853 7.35077 6.75428L7.3508 6.75427C7.77742 6.63996 8.16369 6.53646 8.51621 6.44531"/><path d="M11.7773 10L16.607 11.2941"/><path d="M11 12.8977L13.8978 13.6742"/></g>',
    ],
    clock: [
      'lucide:clock-7',
      [2, 2, 20, 20],
      '<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l-2 4"/></g>',
    ],
    plug: [
      'lucide:at-sign',
      [2, 2, 20, 20],
      '<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"/></g>',
    ],
    dots: [
      'lucide:ellipsis',
      [4, 11, 16, 2],
      '<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></g>',
    ],
    pr: [
      'solar:git-pull-request-linear',
      [2, 2, 20, 20.735],
      '<g fill="none" stroke="currentColor" stroke-linecap="round"><path d="M8 5C8 6.65685 6.65685 8 5 8C3.34315 8 2 6.65685 2 5C2 3.34315 3.34315 2 5 2C6.65685 2 8 3.34315 8 5Z"/><path d="M8 19.7354C8 21.3923 6.65685 22.7354 5 22.7354C3.34315 22.7354 2 21.3923 2 19.7354C2 18.0786 3.34315 16.7354 5 16.7354C6.65685 16.7354 8 18.0786 8 19.7354Z"/><path d="M5 16.7354L5 8"/><path d="M22 19.0039C22 20.6608 20.6569 22.0039 19 22.0039C17.3431 22.0039 16 20.6608 16 19.0039C16 17.3471 17.3431 16.0039 19 16.0039C20.6569 16.0039 22 17.3471 22 19.0039Z"/><path stroke-linejoin="round" d="M12 5L16.3138 5.00405C17.1858 5.00405 17.7485 5.37787 18.0143 5.61058L18.0143 5.61061C18.1264 5.70871 18.1824 5.75776 18.2043 5.77944C18.2262 5.80112 18.2764 5.85744 18.3769 5.97008C18.6146 6.23656 18.9997 6.80422 18.9997 7.68575L19 16M15 8L12 5L15 2"/></g>',
    ],
    grid: [
      'solar:widget-5-linear',
      [2, 2.5, 19.5, 19],
      '<g fill="none" stroke="currentColor" stroke-linecap="round"><path d="M17.5 21.5C15.6144 21.5 14.6716 21.5 14.0858 20.9142C13.5 20.3284 13.5 19.3856 13.5 17.5V15.5C13.5 13.6144 13.5 12.6716 14.0858 12.0858C14.6716 11.5 15.6144 11.5 17.5 11.5C19.3856 11.5 20.3284 11.5 20.9142 12.0858C21.5 12.6716 21.5 13.6144 21.5 15.5V17.5C21.5 19.3856 21.5 20.3284 20.9142 20.9142C20.3284 21.5 19.3856 21.5 17.5 21.5Z"/><path d="M6 2.5C4.11438 2.5 3.17157 2.5 2.58579 3.08579C2 3.67157 2 4.61438 2 6.5V8.5C2 10.3856 2 11.3284 2.58579 11.9142C3.17157 12.5 4.11438 12.5 6 12.5C7.88562 12.5 8.82843 12.5 9.41421 11.9142C10 11.3284 10 10.3856 10 8.5V6.5C10 4.61438 10 3.67157 9.41421 3.08579C8.82843 2.5 7.88562 2.5 6 2.5Z"/><path d="M16.5 8.5H18.5C19.4319 8.5 19.8978 8.5 20.2654 8.34776C20.7554 8.14477 21.1448 7.75542 21.3478 7.26537C21.5 6.89782 21.5 6.43188 21.5 5.5C21.5 4.56812 21.5 4.10218 21.3478 3.73463C21.1448 3.24458 20.7554 2.85523 20.2654 2.65224C19.8978 2.5 19.4319 2.5 18.5 2.5H16.5C15.5681 2.5 15.1022 2.5 14.7346 2.65224C14.2446 2.85523 13.8552 3.24458 13.6522 3.73463C13.5 4.10218 13.5 4.56812 13.5 5.5C13.5 6.43188 13.5 6.89782 13.6522 7.26537C13.8552 7.75542 14.2446 8.14477 14.7346 8.34776C15.1022 8.5 15.5681 8.5 16.5 8.5Z"/><path d="M5 15.5H7C7.93188 15.5 8.39782 15.5 8.76537 15.6522C9.25542 15.8552 9.64477 16.2446 9.84776 16.7346C10 17.1022 10 17.5681 10 18.5C10 19.4319 10 19.8978 9.84776 20.2654C9.64477 20.7554 9.25542 21.1448 8.76537 21.3478C8.39782 21.5 7.93188 21.5 7 21.5H5C4.06812 21.5 3.60218 21.5 3.23463 21.3478C2.74458 21.1448 2.35523 20.7554 2.15224 20.2654C2 19.8978 2 19.4319 2 18.5C2 17.5681 2 17.1022 2.15224 16.7346C2.35523 16.2446 2.74458 15.8552 3.23463 15.6522C3.60218 15.5 4.06812 15.5 5 15.5Z"/></g>',
    ],
    download: [
      'lucide:download',
      [3, 3, 18, 18],
      '<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3m9 12v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10l5 5l5-5"/></g>',
    ],
    reload: [
      'lucide:refresh-cw',
      [3, 3, 18, 18],
      '<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0 1 9-9a9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5m5 4a9 9 0 0 1-9 9a9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></g>',
    ],
    annotate: [
      'lucide:square-dashed-mouse-pointer',
      [3, 3, 18.999, 18.999],
      '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" d="M12.034 12.681a.498.498 0 0 1 .647-.647l9 3.5a.5.5 0 0 1-.033.943l-3.444 1.068a1 1 0 0 0-.66.66l-1.067 3.443a.5.5 0 0 1-.943.033zM5 3a2 2 0 0 0-2 2m16-2a2 2 0 0 1 2 2M5 21a2 2 0 0 1-2-2M9 3h1M9 21h2m3-18h1M3 9v1m18-1v2M3 14v1"/>',
    ],
    comment: [
      'lucide:message-square',
      [2, 3, 20, 18.996],
      '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"/>',
    ],
    more: [
      'lucide:ellipsis',
      [4, 11, 16, 2],
      '<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></g>',
    ],
    copy: [
      'lucide:copy',
      [2, 2, 20, 20],
      '<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></g>',
    ],
    thumbs: [
      'lucide:thumbs-up',
      [2, 2, 19.83, 20],
      '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" d="M15 5.88L14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88M7 10v12"/>',
    ],
    speaker: [
      'lucide:volume-2',
      [2, 3.998, 20, 16.006],
      '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298zM16 9a5 5 0 0 1 0 6m3.364 3.364a9 9 0 0 0 0-12.728"/>',
    ],
    shield: [
      'lucide:shield-exclamation-point',
      [4, 2, 16, 20.003],
      '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1zm-8-5v4m0 4h.01"/>',
    ],
    brain: [
      'lucide:brain',
      [1.998, 2.001, 20.003, 19.994],
      '<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M12 18V5m3 8a4.17 4.17 0 0 1-3-4a4.17 4.17 0 0 1-3 4m8.707-6.706A3 3 0 1 0 12 5a3 3 0 1 0-5.707 1.294"/><path d="M17.996 5.125a4 4 0 0 1 2.526 5.77"/><path d="M18 18a4 4 0 0 0 2-7.465"/><path d="M19.967 17.482a4 4 0 1 1-7.967.517a4 4 0 1 1-7.967-.517"/><path d="M6 18a4 4 0 0 1-2-7.465"/><path d="M6.004 5.125a4 4 0 0 0-2.526 5.77"/></g>',
    ],
    mic: [
      'lucide:mic',
      [5, 2, 14, 20],
      '<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19v3m7-12v2a7 7 0 0 1-14 0v-2"/><rect width="6" height="13" x="9" y="2" rx="3"/></g>',
    ],
    voice: [
      'solar:soundwave-linear',
      [4, 4, 16, 16],
      '<g fill="none" stroke="currentColor" stroke-linecap="round"><path d="M12 4L12 20"/><path d="M16 7L16 17"/><path d="M8 7L8 17"/><path d="M20 11L20 13"/><path d="M4 11L4 13"/></g>',
    ],
    up: [
      'lucide:arrow-up',
      [5, 5, 14, 14],
      '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" d="m5 12l7-7l7 7m-7 7V5"/>',
    ],
    stop: [
      'lucide:square',
      [3, 3, 18, 18],
      '<rect width="18" height="18" x="3" y="3" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" rx="2"/>',
    ],
    rGlobe: [
      'lucide:globe',
      [2, 2, 20, 20],
      '<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20a14.5 14.5 0 0 0 0-20M2 12h20"/></g>',
    ],
    rImages: [
      'lucide:images',
      [2, 2, 20, 20],
      '<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="m22 11l-1.296-1.296a2.4 2.4 0 0 0-3.408 0L11 16"/><path d="M4 8a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2"/><circle cx="13" cy="7" r="1" fill="currentColor"/><rect width="14" height="14" x="8" y="2" rx="2"/></g>',
    ],
    rBook: [
      'lucide:book',
      [4, 2, 16, 20],
      '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20"/>',
    ],
    rTerm: [
      'lucide:square-terminal',
      [3, 3, 18, 18],
      '<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="m7 11l2-2l-2-2m4 6h4"/><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/></g>',
    ],
    rPlug: [
      'lucide:plug',
      [6, 2, 12, 20],
      '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" d="M12 22v-5m3-9V2m2 6a1 1 0 0 1 1 1v4a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1zM9 8V2"/>',
    ],
  };

  const icon = (name, ink, cls = '', o = {}) => {
    const [, [x, y, w, h], body] = I[name],
      b = o.b || 16,
      sw = o.sw ?? 1.15,
      fill = !/stroke=/.test(body);
    const k = typeof ink === 'object' ? (ink.h - (fill ? 0 : sw)) / h : (ink - (fill ? 0 : sw)) / w;
    const s = b / k,
      cx = x + w / 2,
      cy = y + h / 2;
    return `<i class="cx-i ${cls}"><svg viewBox="${(cx - s / 2).toFixed(3)} ${(cy - s / 2).toFixed(3)} ${s.toFixed(3)} ${s.toFixed(3)}" style="stroke-width:${(sw / k).toFixed(3)}${o.flip ? ';transform:scaleX(-1)' : ''}">${body}</svg></i>`;
  };

  const FAV =
    'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9Ii00NyAtNTAgNjMwIDYzMCI+PHJlY3QgeD0iLTQ3IiB5PSItNTAiIHdpZHRoPSI2MzAiIGhlaWdodD0iNjMwIiByeD0iMTI2IiBmaWxsPSIjMTAxMzIxIi8+PHBhdGggZmlsbD0iI2I2YzRmZiIgZD0iTTIyNC42IDE0LjZDMjA4LjggMjQuOCAyMDIuNCAyOS40IDIwMi4yIDMxQzIwMiAzMi4yIDIwMi44IDQzIDIwNCA1NS4yQzIwNy4yIDkwLjIgMjA4LjIgMTA4LjQgMjA3LjQgMTIyLjRDMjA2LjggMTM0LjQgMjA3IDEzNi40IDIwOS40IDE0Ni40QzIxNSAxNjkuNiAyMjYuNCAyMDMuNiAyNDAuMiAyMzguOEMyNDMuNCAyNDcuMiAyNDYgMjU0LjQgMjQ1LjggMjU0LjZDMjQ1LjYgMjU0LjggMjM4LjQgMjUwIDIzMCAyNDMuOEMxODMuMiAyMTAuNCAxNjQuNCAyMDAuNiAxNDcgMjAwLjZDMTIwIDIwMC44IDU1IDIxOS40IDUuNiAyNDEuNEwtMC40IDI0NC4yTDYuNCAyNDguNEMxMC4yIDI1MC42IDI4LjYgMjYyLjYgNDcuNCAyNzQuOEMxMDMuNCAzMTEuNiAxMTYuMiAzMTguOCAxMzIuNiAzMjNDMTQzLjQgMzI2IDE0NyAzMjUuNCAxNzYuNiAzMTYuNkMyMDcuOCAzMDcuNCAyMjcuMiAzMDIuNCAyMjkuNCAzMDMuNEMyMzMuNiAzMDUgMjMxIDMwNy44IDIxOC42IDMxNS40QzE4OS44IDMzMy4yIDE2Ny44IDM1MS44IDE1NSAzNjkuOEMxNDUuMiAzODMuNiAxNDMuNCAzODggMTQwLjQgNDA3LjZDMTM5IDQxNi44IDEzNS42IDQzOCAxMzIuOCA0NTQuNEMxMzAuMiA0NzAuOCAxMjguMiA0ODQuNCAxMjguNCA0ODQuOEMxMjguOCA0ODUgMTM0LjQgNDg0LjYgMTQxIDQ4My42QzE3MC40IDQ3OS4yIDE3My40IDQ4MiAxNzEuMiA1MTFDMTcwLjggNTE3LjQgMTcwLjQgNTIyLjYgMTcwLjYgNTIyLjhDMTcxLjQgNTI0IDE5Ny42IDUwMyAyMTMuNCA0ODguNkMyNjkuNiA0MzcuMiAyOTguNCAzNzQuNiAyODQuNiAzMzMuNkMyODMuMiAzMjkuMiAyODIuMiAzMjUuNiAyODIuNCAzMjUuNEMyODMuMiAzMjQuNCAyOTUuMiAzMzguNiAzMDIgMzQ5QzMxMi4yIDM2NC4yIDMxNi44IDM3MiAzMjguNiAzOTMuNEMzMzQuNiA0MDQuNCAzMzkuMiA0MTEuNiAzNDAuNCA0MTJDMzQxLjYgNDEyLjYgMzQ5LjQgNDE0LjggMzU4IDQxN0MzOTUgNDI2LjIgNDMzIDQ0My42IDQ2MyA0NjUuMkM0NzUuNiA0NzQgNDg0IDQ4MS4yIDUxMC40IDUwNC44QzUzNS4yIDUyNy4yIDUzNiA1MjcuOCA1MzYgNTI1LjZDNTM2IDUyMi4yIDUzMC44IDQ5Ni44IDUyOC40IDQ4OC40QzUyMS42IDQ2NC42IDQ4OCA0MDcuOCA0NDcuOCAzNTEuOEM0MjQuOCAzMjAuMiAzOTAuNCAyOTguOCAzNDIuNiAyODdDMzIyLjQgMjgxLjggMzI0LjIgMjgyLjYgMzI2LjYgMjgxLjJDMzMxIDI3OC44IDM1Mi4yIDI3NS42IDQwMyAyNzBDNDEzLjIgMjY4LjggNDIzIDI2Ny40IDQyNC42IDI2N0M0MzAuNCAyNjUgNDQxLjIgMjUyLjIgNDYxLjggMjIyLjRDNDY3LjggMjEzLjYgNDczLjYgMjA1LjggNDc0LjggMjA0LjhDNDc1LjggMjAzLjggNDg3LjIgMTk4LjQgNTAwIDE5M0M1MjQuOCAxODIuNCA1MjggMTgwLjggNTI4IDE3OC42QzUyOCAxNzYuNCA0OTAgMTU0LjIgNDY3LjggMTQzLjRDNDI5LjQgMTI1LjIgNDAwLjIgMTIxLjYgMzgyLjQgMTMzLjJDMzY1LjIgMTQ0LjYgMzMyLjQgMTg0IDMwOC44IDIyMkMyOTkuOCAyMzYuNCAyOTcuMiAyMzguNiAyOTUgMjMzLjhDMjk0IDIzMS44IDI5NC42IDIyOCAyOTcuOCAyMTQuNEMzMDQuNCAxODYuOCAzMDcuMiAxNzAuOCAzMDcuOCAxNTUuOEMzMDguNCAxMzkuNiAzMDguNiAxNDAuMiAyOTIuOCAxMTNDMjcwLjIgNzQgMjYyLjYgNTQuNiAyNTMuNiAxNC40QzI1MS44IDYuMiAyNDkuMiAwIDI0Ny42IDBDMjQ3IDAuMiAyMzYuNiA2LjYgMjI0LjYgMTQuNlpNMjc1IDIzOS44QzI3NyAyNDAuOCAyODAuOCAyNDMgMjgzLjQgMjQ0LjZDMjg4IDI0Ny4yIDI4OS4yIDI0Ny40IDI5OS40IDI0Ny42QzMyMC40IDI0Ny44IDMyNS40IDI1NS4yIDMxNi42IDI3Mi44QzMxMS44IDI4Mi40IDMxMS42IDI4NCAzMTQuMiAyOTMuNEMzMTguOCAzMTEuNCAzMTEuNCAzMTguMiAyOTEuOCAzMTRDMjgwLjggMzExLjYgMjczLjggMzExLjQgMjY1LjggMzEzLjZDMjU1LjQgMzE2LjIgMjUwIDMxMy44IDI0OC4yIDMwNS4yQzI0Ni44IDI5OS4yIDI0NC44IDI5Ni42IDIzOC4yIDI5MkMyMjYuNCAyODQuMiAyMjcuOCAyNzguMiAyNDMgMjY5QzI1MC44IDI2NC40IDI1My4yIDI2MSAyNTUgMjUyLjhDMjU3LjQgMjQxIDI2Ni40IDIzNS4yIDI3NSAyMzkuOFoiLz48L3N2Zz4=';

  const APP = ((window.FILM_DATA || {}).config || {}).app || {};
  const CHATS = APP.chats || ['My project'];
  const shown = (c) => String(c).replace(/…$/, '');
  const FOLDERS_A = [];
  const FOLDERS_B = [];
  const ROW = 31;

  function windowHTML(o = {}) {
    const chats = o.chats || CHATS,
      on = o.on ?? 0;
    const run = new Set(o.run || []),
      unread = new Set(o.unread || []);
    const title = o.title ?? chats[on] ?? '',
      runs = /…$/.test(title);
    const tabs = o.tabs || [APP.project || 'Preview'];
    const rows = o.rows || [];

    const sideRows = [
      `<p class="n">${icon('compose', 12.5)}<span>New chat</span></p>`,
      `<p class="n"><i class="you"></i><span>Your dot</span><b class="bd">${esc(o.badge ?? 29)}</b></p>`,
      '<hr>',
      ...FOLDERS_A.map(
        ([f, u], i) =>
          `<p class="f${i ? '' : ' gap'}">${icon('folder', 13)}<span>${esc(f)}</span>${u ? '<i class="ud"></i>' : ''}</p>`,
      ),
      `<p class="f gap">${icon('folderOpen', 13)}<span>HTML Pages</span></p>`,
      ...chats.map(
        (c, i) =>
          `<p class="c${i === on ? ' on' : ''}${run.has(i) ? ' run' : ''}${unread.has(i) ? ' unr' : ''}"><span>${esc(shown(c))}</span>${run.has(i) ? spinner() : unread.has(i) ? '<i class="ud"></i>' : ''}</p>`,
      ),
      ...FOLDERS_B.map((f, i) => `<p class="f${i ? '' : ' gap2'}">${icon('folder', 13)}<span>${esc(f)}</span></p>`),
    ];

    const chatY = 120 + on * ROW;
    const listH = (o.h || 600) - 44 - 3.5 - 51 - 50;
    const scroll =
      o.scroll === 'auto' || o.scroll == null
        ? Math.max(0, Math.min(chatY + ROW + 40 - listH, chatY - 30 * 2 - 66) * (chatY + ROW > listH ? 1 : 0))
        : o.scroll;
    const msgs =
      o.msgs ??
      [
        `<p class="u cx-u"></p>`,
        `<p class="a cx-a">${esc(o.reply || '')}</p>`,
        ...rows.map((r, i) => `<p class="r cx-r${i === o.hot ? ' h' : ''}">${esc(r)}</p>`),
      ].join('');
    const fav = `<img src="${esc(o.favicon || FAV)}" alt="">`;
    return `<div class="cx${o.dark === false ? '' : ' cx-dk'}${o.off ? ' cx-off' : ''}${o.cls ? ' ' + o.cls : ''}" data-window${o.style ? ` style="${o.style}"` : ''}>
<div class="cx-panel"></div>
<div class="cx-tb"><div class="cx-dots"><i></i><i></i><i></i></div>${icon('back', 12, 'tb-back')}${icon('fwd', 12, 'tb-fwd')}${icon('sideL', 13, 'tb-side')}<i class="tb-sep" style="left:${290.25 * 1.5}px"></i>
<div class="cx-ttl">${icon('folder', 13)}<span>${esc(shown(title))}${runs ? '<s class="more">mmmmmmmmmm</s>' : ''}</span>${icon('chev', 7, 'chev', { b: 12, sw: 0.95 })}</div>${icon('share', 12, 'tb-share')}${icon('list', 13.5, 'tb-list')}<i class="tb-sep" style="left:${610.25 * 1.5}px"></i>${icon('expand', 8, 'tb-exp')}${icon('sideR', 13, 'tb-pane')}</div>
<div class="cx-rail"><u class="on" style="top:${8 * 1.5}px">${icon('home', 16.5)}</u><u style="top:${54 * 1.5}px">${icon('cards', 18.5, '', { sw: 1.25 })}</u><u style="top:${98 * 1.5}px">${icon('clock', 16, '', { sw: 1.25 })}</u><u style="top:${142 * 1.5}px">${icon('plug', 16.5, '', { sw: 1.25 })}</u><u style="top:${186 * 1.5}px">${icon('dots', 15, '', { sw: 1.25 })}</u><i class="rs" style="top:${228 * 1.5}px"></i><u style="top:${239 * 1.5}px">${icon('pr', { h: 15 }, '', { sw: 1.25 })}</u><u style="top:${283 * 1.5}px">${icon('grid', 16, '', { sw: 1.25 })}</u>
<b class="dl">${icon('download', 11, '', { b: 13, sw: 1.4 })}</b><b class="use"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11.1" fill="none" stroke="var(--w-use)" stroke-width="1.8"/><path d="M12 .9A11.1 11.1 0 0 1 17.55 21.6" fill="none" stroke="var(--w-use-arc)" stroke-width="1.8"/><path d="M12 7l5 5-5 5-5-5z" fill="var(--w-use-in)"/></svg></b><span class="av">${APP.avatar ? `<img class="av-img" alt="" src="${APP.avatar}">` : ''}</span></div>
<div class="cx-side"><div class="sh"><h4>Codex${icon('chev', 8, '', { b: 12, sw: 1.15 })}</h4>${icon('bell', 12, 'bell' + (o.bellDot ? ' dot' : ''))}${icon('search', 12, 'find')}</div>
<div class="sl"><div style="transform:translateY(${(-scroll * 1.5).toFixed(1)}px)">${sideRows.join('')}</div></div>
<div class="sf">Recents${icon('chevR', { h: 9 }, '', { b: 12, sw: 1.6 })}${run.size ? spinner() : '<i class="ud"></i>'}</div></div>
<div class="cx-chat">${msgs}
<div class="cx-box"><div class="cx-in"><span class="tx cx-tx"></span><i class="caret"></i><span class="cx-ph">${esc(o.ph ?? 'Work with Codex')}</span></div>${icon('plus', 12, 'pl', { sw: 1.3 })}${icon('shield', { h: 13 }, 'fa')}${icon('brain', 13, 'md')}${icon('mic', { h: 14.5 }, 'mic')}<b class="go${o.send ? ' ' + o.send : ''}">${icon('voice', 12, 'g-voice', { sw: 1.5 })}${icon('up', 12, 'g-send', { sw: 1.6 })}${icon('stop', 10, 'g-stop')}</b></div></div>
<div class="cx-web"><div class="cx-tabs">${tabs.map((t, i) => `<div class="tab ${i ? 'off' : 'on'}" style="left:${((7.5 + i * 243) * 1.5).toFixed(2)}px"><i class="fv">${i ? (o.favicons?.[i] ? `<img src="${esc(o.favicons[i])}" alt="">` : icon('rGlobe', 11, '', { b: 14 })) : fav}</i><span class="tt">${esc(t)}</span>${i ? '' : icon('x', 7, 'x', { b: 12 })}</div>`).join('')}${tabs.length > 1 ? `<i class="tsep" style="left:${((7.5 + tabs.length * 243 - 6.75) * 1.5).toFixed(2)}px"></i>` : ''}<i class="nt-at" style="left:${((7.5 + tabs.length * 243 - 6.5 + 10.5) * 1.5).toFixed(2)}px">${icon('plus', 12, 'nt')}</i></div>
<div class="cx-bar"><div class="pill p1">${icon('back', 12, 'b')}${icon('fwd', 12, 'f')}<i class="s"></i>${icon('reload', 13, 'r')}</div><div class="pill p2">${icon('annotate', 13.5)}Annotate</div><div class="url">${esc(o.url || '127.0.0.1:18745')}</div><div class="pill p3">${icon('comment', 12, 'cm')}${icon('download', 12, 'dn')}</div><div class="pill p4">${icon('more', 12)}</div></div>
<div class="cx-view"><img class="a" alt=""><img class="b" alt=""></div></div>
<div class="cx-lift"><img class="a" alt=""><img class="b" alt=""></div>
</div>`;
  }
  function spinner() {
    return '<i class="sp"><svg viewBox="0 0 18 18"><circle cx="9" cy="9" r="7.6" fill="none" stroke="var(--w-spin-tail)" stroke-width="1.9"/><path d="M9 1.4A7.6 7.6 0 1 1 1.4 9" fill="none" stroke="var(--w-spin)" stroke-width="1.9"/></svg></i>';
  }

  const rowIcon = (text) =>
    /image|screenshot|picture/i.test(text)
      ? 'rImages'
      : /^(read|explored|listed|searched files)/i.test(text)
        ? 'rBook'
        : /browser|web|searched|opened/i.test(text)
          ? 'rGlobe'
          : /integration|connector/i.test(text)
            ? 'rPlug'
            : 'rTerm';

  function decorate(root = document) {
    for (const r of root.querySelectorAll('.cx-chat > .r'))
      if (!r.querySelector(':scope > .ri')) r.insertAdjacentHTML('afterbegin', icon(rowIcon(r.textContent), 13, 'ri'));
  }
  if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
    const mo = new MutationObserver((ms) => {
      if (
        ms.some((m) =>
          [...m.addedNodes].some(
            (n) => n.nodeType === 1 && (n.matches?.('.r, .cx, section') || n.querySelector?.('.cx-chat > .r')),
          ),
        )
      )
        decorate();
    });
    const go = () => mo.observe(document.body, { childList: true, subtree: true });
    if (document.body) go();
    else document.addEventListener('DOMContentLoaded', go);
  }

  const clamp = (v) => Math.max(0, Math.min(1, v));
  const outCubic = (k) => 1 - Math.pow(1 - clamp(k), 3);
  const SPIN = 2.0;
  function spin(cx, t) {
    for (const s of cx.querySelectorAll('.sp')) s.style.transform = `rotate(${(((t / SPIN) * 360) % 360).toFixed(2)}deg)`;
  }

  const SHIMMER = { period: 1.6, band: 0.28 };
  const ROW_IN = 0.18;
  function working(el, t, from, to = Infinity, o = {}) {
    if (o.text != null && el.textContent !== o.text) el.textContent = o.text;
    el.classList.add('st');
    const on = t >= from && t < to;
    el.classList.toggle('sh-t', on);
    if (!on) return;
    const p = ((t - from) / SHIMMER.period) % 1,
      w = SHIMMER.band * 100,
      c = -w + p * (100 + 2 * w);
    el.style.setProperty('--s0', (c - w).toFixed(2) + '%');
    el.style.setProperty('--s1', c.toFixed(2) + '%');
    el.style.setProperty('--s2', (c + w).toFixed(2) + '%');
  }
  function stream(el, text, t, from, cps = 90) {
    const n = Math.max(0, Math.floor((t - from) * cps));
    let cut = n >= text.length ? text.length : text.lastIndexOf(' ', n);
    if (cut < 0) cut = 0;
    const s = text.slice(0, cut);
    if (el.dataset.sv !== s) {
      el.dataset.sv = s;
      el.textContent = s;
    }
    return clamp(n / text.length);
  }
  function rows(cx, t, list) {
    for (const [el, at] of list) {
      const k = outCubic((t - at) / ROW_IN);
      el.style.display = t >= at ? '' : 'none';
      el.style.opacity = k.toFixed(3);
      el.style.transform = k < 1 ? `translateY(${((1 - k) * 6).toFixed(2)}px)` : '';
    }
  }
  function expand(el, t, at) {
    const k = outCubic((t - at) / 0.22);
    el.classList.toggle('x', t >= at);
    const cv = el.querySelector('.cv');
    if (cv) cv.style.transform = `rotate(${(90 * k).toFixed(1)}deg)`;
    let n = el.nextElementSibling;
    while (n && n.classList.contains('rk')) {
      n.style.display = t >= at ? '' : 'none';
      n.style.opacity = k.toFixed(3);
      n = n.nextElementSibling;
    }
  }

  function busy(cx, t, from, to = Infinity, o = {}) {
    const cs = cx.querySelectorAll('.cx-side p.c'),
      i = o.chat ?? [...cs].findIndex((p) => p.classList.contains('on'));
    const on = t >= from && t < to;
    send(cx, on ? 'stop' : o.send || 'voice');
    run(cx, i, on);
    const p = cs[i];
    if (p) {
      const ud = p.querySelector('.ud');
      if (!on && o.unread && t >= to && !ud) {
        p.classList.add('unr');
        p.insertAdjacentHTML('beforeend', '<i class="ud"></i>');
      } else if ((on || t < to) && ud && !o.keepDot) {
        ud.remove();
        p.classList.remove('unr');
      }
    }
    if (o.status) {
      o.status.style.display = on ? '' : 'none';
      working(o.status, t, from, to, { text: o.text ?? 'Working' });
    }
    spin(cx, t);
  }
  function send(cx, state) {
    const g = cx.querySelector('.cx-box .go');
    g.classList.toggle('send', state === 'send');
    g.classList.toggle('stop', state === 'stop');
  }
  function run(cx, i, on) {
    const p = cx.querySelectorAll('.cx-side p.c')[i];
    if (!p) return;
    const has = p.querySelector('.sp');
    p.classList.toggle('run', !!on);
    if (on && !has) p.insertAdjacentHTML('beforeend', spinner());
    else if (!on && has) has.remove();
  }
  function select(cx, i) {
    const cs = cx.querySelectorAll('.cx-side p.c');
    cs.forEach((p, j) => p.classList.toggle('on', j === i));
    const tt = cx.querySelector('.cx-ttl span');
    if (tt && cs[i] && tt.firstChild && tt.firstChild.nodeType === 3) tt.firstChild.textContent = cs[i].textContent;
  }

  const acts = () =>
    `<div class="acts">${icon('copy', 12.5, '', { b: 17, sw: 1.05, flip: true })}${icon('thumbs', 15, '', { b: 17, sw: 1.05 })}${icon('speaker', 14, '', { b: 17, sw: 1.05 })}${icon('more', 12, '', { b: 17, sw: 1.05 })}</div>`;
  window.CX = {
    window: windowHTML,
    icon,
    acts,
    decorate,
    rowIcon,
    I,
    CHATS,
    esc,
    spin,
    working,
    stream,
    rows,
    expand,
    busy,
    send,
    run,
    select,
    SPIN,
    SHIMMER,
    ROW_IN,
  };
})();
