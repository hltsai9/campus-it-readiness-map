// How the page asks your device website for a room and a rack. This is an example with a made-up address.
// Save your own copy as device-lookup.js in this folder. Git ignores that file, so your real address stays out of the repository.
window.DEVICE_LOOKUP = {
  // The address to ask. {name} becomes the device name.
  url: 'https://devices.example.com/api/devices/{name}',

  // Where the room and the rack stand in the answer. For {"data": {"room": "Data hall 1", "rack": "C-07"}} that is:
  room: 'data.room',
  rack: 'data.rack',

  // If the website has only pages and no API, use patterns instead. The part in brackets is taken:
  // room: /Room:\s*([^<\n]+)/,
  // rack: /Rack:\s*([^<\n]+)/,

  // true sends along the sign-in you already have at that website
  signedIn: false,

  // Optional: what your device names look like, to pick them out of a pasted alert.
  // names: /\b[a-z]{2,4}-(?:sw|srv|fw)-\d+\b/i,
};
