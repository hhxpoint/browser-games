extends Area2D
## Bullet projectile for weapons

var velocity: Vector2
var damage: float
var color: Color
var friendly: bool
var size: float = 6.0
var dead: bool = false

func setup(new_velocity: Vector2, new_damage: float, new_color: Color, is_friendly: bool) -> void:
	velocity = new_velocity
	damage = new_damage
	color = new_color
	friendly = is_friendly
	
	var body: CollisionShape2D = $CollisionShape2D
	body.shape = CircleShape2D.new()
	body.shape.radius = size / 2.0

func _physics_process(delta: float) -> void:
	position += velocity * delta
	
	var screen_size := get_viewport_rect().size
	if position.x < -50 or position.x > screen_size.x + 50 or \
	   position.y < -50 or position.y > screen_size.y + 50:
		dead = true
		queue_free()
	
	# Check collisions
	var bodies := get_overlapping_bodies()
	for body in bodies:
		if friendly and body.is_in_group("enemies"):
			body.take_damage(damage)
			queue_free()
			return
		elif not friendly and body.is_in_group("player"):
			body.take_damage(damage)
			queue_free()
			return

func _draw() -> void:
	draw_circle(Vector2.ZERO, size / 2.0, color)
