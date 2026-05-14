const express = require('express')
const http = require('http')
const { Server } = require('socket.io')

const app = express()
const server = http.createServer(app)
const io = new Server(server, { cors: { origin: '*' } })

const PORT = process.env.PORT || 3000

const EMPTY_ROOM_TTL = 30 * 60 * 1000 // 30분 (ms)

// rooms[code] = {
//   capacity  : number,
//   usedChars : Set<charId>,
//   deleteTimer: timeout | null,
//   members   : {
//     [socketId]: { character, status, timerRunning, nickname, online }
//   },
//   roster    : {
//     [nickname]: { character }   ← 퇴장해도 닉네임→캐릭터 기억
//   }
// }
const rooms = {}

const ALL_CHARS = [
  'cat','dog','rabbit','chick','bear',
  'fox','penguin','frog','hamster','panda','koala','deer'
]

function assignCharacter(roomCode, nickname) {
  const room = rooms[roomCode]
  // 이전에 같은 닉네임이 있으면 같은 캐릭터 재배정
  if (room.roster[nickname]) {
    const prev = room.roster[nickname].character
    room.usedChars.add(prev)
    return prev
  }
  const available = ALL_CHARS.filter(c => !room.usedChars.has(c))
  const picked = available.length > 0
    ? available[Math.floor(Math.random() * available.length)]
    : ALL_CHARS[Math.floor(Math.random() * ALL_CHARS.length)]
  room.usedChars.add(picked)
  room.roster[nickname] = { character: picked }
  return picked
}

// 빈 방 삭제 타이머 시작
function scheduleRoomDelete(code) {
  const room = rooms[code]
  if (!room) return
  clearTimeout(room.deleteTimer)
  room.deleteTimer = setTimeout(() => {
    delete rooms[code]
    console.log(`🗑️  방 자동 삭제 (30분 경과): ${code}`)
  }, EMPTY_ROOM_TTL)
  console.log(`⏳ 빈 방 삭제 예약: ${code} (30분 후)`)
}

// 빈 방 삭제 타이머 취소 (재입장)
function cancelRoomDelete(code) {
  const room = rooms[code]
  if (!room || !room.deleteTimer) return
  clearTimeout(room.deleteTimer)
  room.deleteTimer = null
  console.log(`✅ 방 삭제 취소 (재입장): ${code}`)
}

// 6자리 랜덤 코드 생성 (최대 10회 시도)
function generateCode() {
  for (let i = 0; i < 10; i++) {
    const code = Math.random().toString(36).slice(2, 8).toUpperCase()
    if (!rooms[code]) return code
  }
  return null
}

io.on('connection', socket => {
  console.log(`✅ 연결: ${socket.id}`)

  // ── 방 만들기 ──
  socket.on('create-room', ({ status, nickname, capacity }) => {
    const code = generateCode()
    if (!code) { socket.emit('join-error', '서버가 바빠요. 잠시 후 다시 시도해주세요.'); return }

    rooms[code] = {
      capacity: capacity || 3,
      usedChars: new Set(),
      deleteTimer: null,
      members: {},
      roster: {}
    }

    const assignedCharacter = assignCharacter(code, nickname)
    rooms[code].members[socket.id] = { character: assignedCharacter, status, timerRunning: false, nickname, online: true }

    socket.join(code)
    socket.roomCode = code
    socket.nickname = nickname

    socket.emit('room-created', { code, assignedCharacter, members: rooms[code].members })
    console.log(`🏠 방 생성: ${code} | 호스트: ${nickname} | 캐릭터: ${assignedCharacter} | 최대: ${capacity}명`)
  })

  // ── 방 입장 / 재입장 ──
  socket.on('join-room', ({ code, status, nickname }) => {
    const room = rooms[code]
    if (!room) { socket.emit('join-error', '존재하지 않는 방 코드예요.'); return }

    const onlineCount = Object.values(room.members).filter(m => m.online).length
    const isRejoin = !!room.roster[nickname]

    // 신규 입장 정원 체크 (재입장은 통과)
    if (!isRejoin && onlineCount >= room.capacity) {
      socket.emit('join-error', `방이 꽉 찼어요. (최대 ${room.capacity}명)`); return
    }

    // 빈 방 삭제 타이머 취소
    cancelRoomDelete(code)

    const assignedCharacter = assignCharacter(code, nickname)
    room.members[socket.id] = { character: assignedCharacter, status, timerRunning: false, nickname, online: true }

    socket.join(code)
    socket.roomCode = code
    socket.nickname = nickname

    socket.emit('room-joined', { code, assignedCharacter, members: room.members, isRejoin })
    socket.to(code).emit('member-joined', { id: socket.id, ...room.members[socket.id] })

    console.log(`🚪 ${isRejoin ? '재' : ''}입장: ${nickname} → 방 ${code} | 캐릭터: ${assignedCharacter}`)
  })

  // ── 상태 업데이트 ──
  socket.on('update-state', ({ character, status, timerRunning }) => {
    const code = socket.roomCode
    if(!code || !rooms[code]) return
    const member = rooms[code].members[socket.id]
    if(!member) return
    if(character    !== undefined) member.character    = character
    if(status       !== undefined) member.status       = status
    if(timerRunning !== undefined) member.timerRunning = timerRunning
    socket.to(code).emit('member-updated', { id: socket.id, ...member })
  })

  // ── 연결 끊김 ──
  socket.on('disconnect', () => {
    const code = socket.roomCode
    if (!code || !rooms[code]) return

    const room = rooms[code]
    const member = room.members[socket.id]
    const nickname = member?.nickname ?? socket.id
    const charId   = member?.character

    // 멤버 제거 & 캐릭터 반환
    room.usedChars.delete(charId)
    delete room.members[socket.id]

    const onlineCount = Object.values(room.members).filter(m => m.online).length

    if (onlineCount === 0) {
      // 아무도 없으면 30분 후 자동 삭제 예약
      scheduleRoomDelete(code)
    } else {
      io.to(code).emit('member-left', { id: socket.id })
    }
    console.log(`❌ 퇴장: ${nickname} | 방 ${code} (온라인: ${onlineCount}명)`)
  })
})

// 헬스 체크 (Railway / Render 배포용)
app.get('/', (_, res) => res.send('character-timer server running 🐱'))

server.listen(PORT, () => {
  console.log(`🚀 서버 시작: http://localhost:${PORT}`)
})
