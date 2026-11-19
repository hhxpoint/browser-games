extends Area2D
## Grenade projectile with explosion effect

const EXPLOSION_RADIUS := 120.0
const EXPLOSION_DAMAGE := 50.0

var throw_dir: float = 1.0
var velocity: Vector2 = Vector2.ZERO
var gravity: float = 800.0
var timer: float = 1.5

func _physics_process(delta: float) -> void:
	velocity.y += gravity * delta
	position += velocity * delta
	
	# Bounce on ground
	var ground_y := get_viewport_rect().size.y - 50
	if position.y > ground_y:
		position.y = ground_y
		velocity.y = -200
		velocity.x *= 0.8
	
	timer -= delta
	if timer <= 0:
		explode()

func throw(dir: float) -> void:
	throw_dir = dir
	velocity = Vector2(dir * 400, -300)

func explode() -> void:
	SoundManager.play("explosion")
	ScreenShake.shake(0.3, 15)
	
	# Visual effect
	var explosion: GPUParticles2D = GPUParticles2D.new()
	explosion.amount = 40
	explosion.lifetime = 0.5
	explosion.explosiveness = 0.8
	explosion.process_material = ParticleProcessMaterial.new()
	get_parent().add_child(explosion)
	explosion.global_position = global_position
	explosion.emit()
	explosion.call_deferred("emit");
	
	# Damage enemies
	get_tree().call_group("enemies", "take_damage_at", global_position, EXPLOSION_RADIUS, EXPLOSION_DAMAGE)
	
	# Damage boss
	var boss = get_tree().get_first_node_in_group("boss")
	if boss:
		var dist := boss.global_position.distance_to(global_position)
		if dist < EXPLOSION_RADIUS:
			boss.take_damage(EXPLOSION_DAMAGE * 0.8)
	
	queue_free()

func _draw() -> void:
	var grenade_color := Color("#666666") if timer > 0.5 else Color("#ff0000")
	draw_circle(Vector2.ZERO, 8, grenade_color)
