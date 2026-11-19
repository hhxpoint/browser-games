extends CharacterBody2D
## Player character controller for Soul Shooter
## Handles movement, combat, skills and defense mechanics

const SPEED := 300.0
const JUMP_VELOCITY := -650.0
const GRAVITY := 1800.0
const WALL_SLIDE_SPEED := 100.0
const DASH_SPEED := 600.0
const DASH_DURATION := 0.15
const DASH_COOLDOWN := 0.5
const STAMINA_MAX := 100.0
const STAMINA_REGEN := 30.0
const DASH_STAMINA_COST := 20.0

enum State { NORMAL, BLOCKING, DASHING, STUNNED, DEAD }

@export var max_hp := 100.0
@export var current_weapon: int = 0
@export var weapons: Array[String] = ["pistol", "smg", "shotgun", "knife"]

var hp: float
var stamina: float
var facing := 1.0
var state := State.NORMAL
var grounded := false
var wall_sliding := false
var wall_dir := 0

# Weapon data
var ammo: Dictionary = {"pistol": 60, "smg": 120, "shotgun": 36}
var ammo_max: Dictionary = {"pistol": 60, "smg": 120, "shotgun": 36}
var weapon_data: Dictionary = {
	"pistol": {"damage": 15, "rate": 0.3, "spread": 0.0, "bullet_speed": 800, "melee": false},
	"smg": {"damage": 8, "rate": 0.08, "spread": 0.15, "bullet_speed": 700, "melee": false},
	"shotgun": {"damage": 12, "rate": 0.6, "spread": 0.4, "bullet_speed": 600, "pellets": 6, "melee": false},
	"knife": {"damage": 35, "rate": 0.25, "melee": true}
}

# Cooldowns
var shoot_cooldown := 0.0
var melee_attack := false
var melee_timer := 0.0
var melee_cooldown := 0.0
var parry_window := 0.0
var parry_cooldown := 0.0
var dash_timer := 0.0
var dash_cooldown := 0.0
var dash_invincible := 0.0
var invincible := 0.0
var stunned := 0.0
var grenade_cooldown := 0.0
var flash_cooldown := 0.0

# Skill cooldowns
const GRENADE_MAX_COOLDOWN := 10.0
const FLASH_MAX_COOLDOWN := 15.0

# Animation
var anim_timer := 0.0
var anim_frame := 0

# References
@onready var sprite: Sprite2D = $Sprite2D
@onready var weapon_arm: Sprite2D = $WeaponArm
@onready var shield: Sprite2D = $Shield
@onready var parry_effect: Sprite2D = $ParryEffect
@onready var audio_manager: AudioStreamPlayer = $AudioStreamPlayer

signal health_changed(new_hp: float)
signal stamina_changed(new_stamina: float)
signal weapon_changed(weapon_name: String)
signal died

func _ready() -> void:
	hp = max_hp
	stamina = STAMINA_MAX
	add_to_group("player")

func _physics_process(delta: float) -> void:
	if state == State.DEAD:
		return
	
	# Update cooldowns
	shoot_cooldown = maxf(shoot_cooldown - delta, 0)
	melee_cooldown = maxf(melee_cooldown - delta, 0)
	parry_cooldown = maxf(parry_cooldown - delta, 0)
	dash_cooldown = maxf(dash_cooldown - delta, 0)
	dash_invincible = maxf(dash_invincible - delta, 0)
	invincible = maxf(invincible - delta, 0)
	stunned = maxf(stunned - delta, 0)
	grenade_cooldown = maxf(grenade_cooldown - delta, 0)
	flash_cooldown = maxf(flash_cooldown - delta, 0)
	
	# Stamina regeneration
	if state != State.DASHING and state != State.BLOCKING:
		stamina = minf(STAMINA_MAX, stamina + STAMINA_REGEN * delta)
	
	# Parry window
	if state == State.BLOCKING:
		parry_window -= delta
		if parry_window <= 0:
			state = State.NORMAL
	
	# Melee attack timer
	if melee_attack:
		melee_timer -= delta
		if melee_timer <= 0:
			melee_attack = false
	
	# Apply gravity except when dashing
	if state != State.DASHING:
		velocity.y += GRAVITY * delta
		if velocity.y > 800:
			velocity.y = 800
	
	# Movement
	var move_input := Input.get_axis("move_left", "move_right")
	
	if state == State.DASHING:
		velocity.x = facing * DASH_SPEED
	elif stunned > 0:
		velocity.x *= 0.9
	elif state == State.BLOCKING:
		var target_speed := 100.0 if move_input != 0 else 0.0
		velocity.x = move_toward(velocity.x, move_input * target_speed, 50)
	else:
		if move_input != 0:
			facing = move_input
			velocity.x = move_toward(velocity.x, move_input * SPEED, 100)
		else:
			velocity.x = move_toward(velocity.x, 0, 50)
	
	# Jump
	if Input.is_action_just_pressed("jump"):
		if grounded:
			velocity.y = JUMP_VELOCITY
			grounded = false
			SoundManager.play("jump")
			emit_signal("stamina_changed", stamina)
		elif wall_sliding and wall_dir != 0:
			velocity.y = -550
			velocity.x = -wall_dir * 300
			facing = -wall_dir
			wall_sliding = false
			SoundManager.play("jump")
	
	# Wall sliding
	wall_sliding = false
	if not grounded and velocity.y > 0:
		if position.x < 30 and Input.is_action_pressed("move_left"):
			wall_sliding = true
			wall_dir = -1
			velocity.y = minf(velocity.y, WALL_SLIDE_SPEED)
		elif position.x > get_viewport_rect().size.x - 30 and Input.is_action_pressed("move_right"):
			wall_sliding = true
			wall_dir = 1
			velocity.y = minf(velocity.y, WALL_SLIDE_SPEED)
	
	# Dash
	if Input.is_action_just_pressed("dash") and dash_cooldown <= 0 and stamina >= DASH_STAMINA_COST:
		state = State.DASHING
		dash_timer = DASH_DURATION
		dash_cooldown = DASH_COOLDOWN
		stamina -= DASH_STAMINA_COST
		dash_invincible = DASH_DURATION
		SoundManager.play("dash")
		emit_signal("stamina_changed", stamina)
	
	if state == State.DASHING:
		dash_timer -= delta
		if dash_timer <= 0:
			state = State.NORMAL
			velocity.x *= 0.3
	
	# Blocking
	var blocking := Input.is_mouse_button_pressed(MOUSE_BUTTON_RIGHT) and grounded and state != State.DASHING
	if blocking:
		if state != State.BLOCKING:
			state = State.BLOCKING
			parry_window = 0.2
	else:
		if state == State.BLOCKING:
			state = State.NORMAL
	
	# Shooting
	if Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT) and state != State.DASHING and not melee_attack:
		shoot()
	
	# Skills
	if Input.is_action_just_pressed("grenade") and grenade_cooldown <= 0:
		use_grenade()
	if Input.is_action_just_pressed("flashbang") and flash_cooldown <= 0:
		use_flashbang()
	
	# Weapon switching
	if Input.is_action_just_pressed("switch_weapon_left"):
		switch_weapon(-1)
	if Input.is_action_just_pressed("switch_weapon_right"):
		switch_weapon(1)
	
	move_and_slide()
	
	# Ground check
	grounded = is_on_floor()
	
	# Animation
	anim_timer += delta
	if anim_timer > 0.1:
		anim_timer = 0
		anim_frame = (anim_frame + 1) % 4
	
	update_visuals()

func shoot() -> void:
	if shoot_cooldown > 0 or state == State.DASHING or melee_attack:
		return
	
	var weapon_name := weapons[current_weapon]
	var data := weapon_data[weapon_name]
	
	if not data.get("melee", false):
		if ammo[weapon_name] <= 0:
			SoundManager.play("empty")
			return
		
		ammo[weapon_name] -= 1
		shoot_cooldown = data.rate
		
		var mouse_pos := get_global_mouse_position()
		var angle := global_position.angle_to_point(mouse_pos)
		
		var pellets: int = data.get("pellets", 1)
		for i in pellets:
			var spread := (randf() - 0.5) * data.spread
			var bullet_angle := angle + spread
			var bullet_velocity := Vector2(cos(bullet_angle), sin(bullet_angle)) * data.bullet_speed
			
			var bullet: Bullet = preload("res://scenes/weapons/bullet.tscn").instantiate()
			bullet.setup(bullet_velocity, data.damage, data.get("color", Color.WHITE), true)
			get_parent().add_child(bullet)
			bullet.global_position = global_position + Vector2(facing * 25, -5)
		
		SoundManager.play("shoot_" + weapon_name)
		emit_signal("weapon_changed", weapon_name)
	else:
		melee_attack_animation()

func melee_attack_animation() -> void:
	if melee_cooldown > 0 or shoot_cooldown > 0:
		return
	
	var weapon_name := weapons[current_weapon]
	var data := weapon_data[weapon_name]
	
	melee_attack = true
	melee_timer = 0.2
	melee_cooldown = 0.3
	shoot_cooldown = 0.2
	
	var melee_range := 50.0
	var attack_pos := global_position + Vector2(facing * 40, 0)
	
	get_tree().call_group("enemies", "take_damage_at", attack_pos, melee_range, data.damage)
	
	SoundManager.play("hit")
	emit_signal("weapon_changed", weapon_name)

func switch_weapon(direction: int) -> void:
	if melee_attack:
		return
	current_weapon = (current_weapon + direction + weapons.size()) % weapons.size()
	SoundManager.play("pickup")
	emit_signal("weapon_changed", weapons[current_weapon])

func use_grenade() -> void:
	if grenade_cooldown > 0 or state == State.DEAD:
		return
	grenade_cooldown = GRENADE_MAX_COOLDOWN
	
	var grenade: Grenade = preload("res://scenes/weapons/grenade.tscn").instantiate()
	get_parent().add_child(grenade)
	grenade.global_position = global_position
	grenade.throw(facing)
	
	SoundManager.play("beep")

func use_flashbang() -> void:
	if flash_cooldown > 0 or state == State.DEAD:
		return
	flash_cooldown = FLASH_MAX_COOLDOWN
	
	get_tree().call_group("enemies", "blind", 3.0)
	SoundManager.play("explosion")

func take_damage(amount: float, knockback_dir: Vector2 = Vector2.ZERO) -> void:
	if state == State.DEAD or invincible > 0 or dash_invincible > 0:
		return
	
	if state == State.BLOCKING and parry_window > 0:
		SoundManager.play("parry")
		parry_cooldown = 0.5
		return
	
	if state == State.BLOCKING:
		amount *= 0.2
		SoundManager.play("block")
	
	hp -= amount
	invincible = 0.5
	stunned = 0.2
	velocity += knockback_dir * 300
	
	emit_signal("health_changed", hp)
	SoundManager.play("hurt")
	
	if hp <= 0:
		hp = 0
		state = State.DEAD
		SoundManager.play("death")
		emit_signal("died")

func heal(amount: float) -> void:
	hp = minf(max_hp, hp + amount)
	emit_signal("health_changed", hp)

func update_visuals() -> void:
	# Flip sprite
	sprite.flip_h = facing < 0
	
	# Shield visibility
	shield.visible = state == State.BLOCKING
	
	# Parry effect
	parry_effect.visible = state == State.BLOCKING and parry_window > 0

func get_current_weapon_name() -> String:
	return weapons[current_weapon]

func is_melee() -> bool:
	return weapon_data[weapons[current_weapon]].get("melee", false)
